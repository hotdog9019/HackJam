"use client";

import dynamic from "next/dynamic";
import { Terminal } from "lucide-react";

const MonacoEditor = dynamic(async () => (await import("@monaco-editor/react")).Editor, {
  ssr: false,
  loading: () => (
    <div className="grid h-[260px] place-items-center rounded-[7px] border border-white/10 bg-black/30 text-sm text-slate-400">
      loading editor
    </div>
  ),
});

const sampleManifest = `name: trust-loop
runtime: container
port: 3000
resources:
  cpuLimitMillicores: 500
  memoryLimitMb: 512
deploy:
  source: Dockerfile
`;

export function OnlineIdePanel() {
  return (
    <div className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Terminal size={17} className="text-stone-300" aria-hidden="true" />
          online IDE
        </div>
        <span className="mono rounded-[6px] border border-white/16 bg-white/[0.04] px-2 py-1 text-xs text-stone-100">
          hackjam.yml
        </span>
      </div>
      <div className="overflow-hidden rounded-[7px] border border-white/10">
        <MonacoEditor
          height="260px"
          defaultLanguage="yaml"
          defaultValue={sampleManifest}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "var(--font-geist-mono)",
            lineNumbersMinChars: 3,
            scrollBeyondLastLine: false,
            wordWrap: "on",
          }}
        />
      </div>
    </div>
  );
}
