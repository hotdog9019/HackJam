import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { assertRouteRole } from "@/lib/rbac";
import { createObjectStorageKey, validateProjectUpload } from "@/lib/upload-policy";

export const runtime = "nodejs";

const requestSchema = z.object({
  projectId: z.string().min(3),
  fileName: z.string().min(1).max(180),
  sizeBytes: z.number().int().positive(),
  mimeType: z.string().optional(),
  currentProjectBytes: z.number().int().min(0).default(0),
});

function getStorageClient() {
  const endpoint = process.env.YANDEX_OBJECT_STORAGE_ENDPOINT;
  const region = process.env.YANDEX_OBJECT_STORAGE_REGION ?? "ru-central1";
  const accessKeyId = process.env.YANDEX_OBJECT_STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.YANDEX_OBJECT_STORAGE_SECRET_ACCESS_KEY;

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return new S3Client({
    endpoint,
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const authError = assertRouteRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN"]);
  if (authError) return authError;

  const body = requestSchema.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "Некорректный запрос", issues: body.error.issues }, { status: 400 });
  }

  const validation = validateProjectUpload(body.data);
  if (!validation.ok) {
    return Response.json({ error: "Файл не прошел проверку", errors: validation.errors }, { status: 422 });
  }

  const storageKey = createObjectStorageKey(body.data.projectId, body.data.fileName);
  const bucket = process.env.YANDEX_OBJECT_STORAGE_BUCKET;
  const client = getStorageClient();

  if (!client || !bucket) {
    return Response.json({
      uploadUrl: `https://stub-object-storage.local/${storageKey}`,
      method: "PUT",
      storageKey,
      artifactKind: validation.kind,
      maxProjectBytes: 500 * 1024 * 1024,
      expiresIn: 900,
      stubbed: true,
    });
  }

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: storageKey,
    ContentType: body.data.mimeType,
    ContentLength: body.data.sizeBytes,
  });
  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 900 });

  return Response.json({
    uploadUrl,
    method: "PUT",
    storageKey,
    artifactKind: validation.kind,
    expiresIn: 900,
    stubbed: false,
  });
}
