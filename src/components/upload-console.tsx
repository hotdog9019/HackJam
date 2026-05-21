"use client";

import { useState } from "react";
import { FileArchive, UploadCloud } from "lucide-react";

const allowed = ["zip", "rar", "pdf", "mp4", "mov"];

export function UploadConsole() {
  const [message, setMessage] = useState("ожидание файла");
  const [busy, setBusy] = useState(false);

  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !allowed.includes(extension)) {
      setMessage("формат не принят");
      return;
    }

    setBusy(true);
    const response = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        projectId: "demo-project",
        fileName: file.name,
        sizeBytes: file.size,
        mimeType: file.type,
        currentProjectBytes: 0,
      }),
    });
    const payload = await response.json();
    setMessage(response.ok ? `готово: ${payload.artifactKind}` : payload.error ?? "ошибка");
    setBusy(false);
  }

  return (
    <label className="focus-within:outline-stone-200 block rounded-[8px] border border-dashed border-white/16 bg-stone-100/[0.045] p-4 transition hover:border-white/22">
      <input type="file" className="sr-only" onChange={onFileChange} />
      <span className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-[7px] bg-stone-100/10 text-stone-100">
          {busy ? <UploadCloud size={18} aria-hidden="true" /> : <FileArchive size={18} aria-hidden="true" />}
        </span>
        <span>
          <span className="block text-sm font-semibold text-white">project upload</span>
          <span className="mono text-xs text-slate-400">{message} / max 500 MiB</span>
        </span>
      </span>
    </label>
  );
}
