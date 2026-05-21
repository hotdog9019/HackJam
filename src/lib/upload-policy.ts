import { nanoid } from "nanoid";
import type { ProjectArtifactKind } from "@/lib/domain";

export const MAX_PROJECT_UPLOAD_BYTES = 500 * 1024 * 1024;

const extensionPolicy: Record<
  string,
  { kind: ProjectArtifactKind; mimePrefixes: string[] }
> = {
  ".zip": { kind: "ARCHIVE", mimePrefixes: ["application/zip", "application/x-zip"] },
  ".rar": { kind: "ARCHIVE", mimePrefixes: ["application/vnd.rar", "application/x-rar"] },
  ".pdf": { kind: "DOCUMENT", mimePrefixes: ["application/pdf"] },
  ".mp4": { kind: "VIDEO", mimePrefixes: ["video/mp4"] },
  ".mov": { kind: "VIDEO", mimePrefixes: ["video/quicktime", "video/mov"] },
};

export type UploadCandidate = {
  fileName: string;
  sizeBytes: number;
  mimeType?: string | null;
  currentProjectBytes?: number;
};

export type UploadValidation =
  | { ok: true; kind: ProjectArtifactKind; extension: string }
  | { ok: false; errors: string[] };

export function getFileExtension(fileName: string) {
  const normalized = fileName.trim().toLowerCase();
  const dotIndex = normalized.lastIndexOf(".");
  return dotIndex >= 0 ? normalized.slice(dotIndex) : "";
}

export function validateProjectUpload(candidate: UploadCandidate): UploadValidation {
  const errors: string[] = [];
  const extension = getFileExtension(candidate.fileName);
  const policy = extensionPolicy[extension];
  const totalBytes = (candidate.currentProjectBytes ?? 0) + candidate.sizeBytes;

  if (!policy) {
    errors.push("Поддерживаются только ZIP, RAR, PDF, MP4 и MOV.");
  }

  if (!Number.isFinite(candidate.sizeBytes) || candidate.sizeBytes <= 0) {
    errors.push("Размер файла должен быть больше нуля.");
  }

  if (totalBytes > MAX_PROJECT_UPLOAD_BYTES) {
    errors.push("Суммарный размер файлов проекта не должен превышать 500 МБ.");
  }

  if (policy && candidate.mimeType) {
    const mime = candidate.mimeType.toLowerCase();
    const isMimeAllowed = policy.mimePrefixes.some((prefix) => mime.startsWith(prefix));
    if (!isMimeAllowed) {
      errors.push("MIME-тип не совпадает с разрешенным форматом файла.");
    }
  }

  if (errors.length > 0 || !policy) {
    return { ok: false, errors };
  }

  return { ok: true, kind: policy.kind, extension };
}

export function createObjectStorageKey(projectId: string, fileName: string) {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 96);
  return `projects/${projectId}/${nanoid(12)}-${safeName}`;
}
