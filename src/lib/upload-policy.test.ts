import { describe, expect, it } from "vitest";
import { MAX_PROJECT_UPLOAD_BYTES, validateProjectUpload } from "@/lib/upload-policy";

describe("upload policy", () => {
  it("accepts an allowed archive inside the 500 MiB quota", () => {
    const result = validateProjectUpload({
      fileName: "build.zip",
      mimeType: "application/zip",
      sizeBytes: 10 * 1024 * 1024,
    });

    expect(result).toEqual({ ok: true, kind: "ARCHIVE", extension: ".zip" });
  });

  it("rejects unsupported formats", () => {
    const result = validateProjectUpload({
      fileName: "malware.exe",
      sizeBytes: 1024,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toContain("ZIP");
  });

  it("rejects files when project quota would exceed 500 MiB", () => {
    const result = validateProjectUpload({
      fileName: "demo.mp4",
      mimeType: "video/mp4",
      sizeBytes: 2,
      currentProjectBytes: MAX_PROJECT_UPLOAD_BYTES,
    });

    expect(result.ok).toBe(false);
  });
});
