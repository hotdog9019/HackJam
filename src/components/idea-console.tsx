"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";

export function IdeaConsole() {
  const [theme, setTheme] = useState("город как API");
  const [ideas, setIdeas] = useState<string[]>([
    "город как API: кооперативный симулятор #1",
    "город как API: инструмент для команд #2",
    "город как API: игра с асимметричными ролями #3",
  ]);
  const [isPending, startTransition] = useTransition();

  function generate() {
    startTransition(async () => {
      const response = await fetch("/api/ideas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ theme, count: 5 }),
      });
      const payload = await response.json();
      if (payload.result?.ok) {
        setIdeas(payload.result.data);
      }
    });
  }

  return (
    <div className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-white">
        <Sparkles size={17} className="text-stone-300" aria-hidden="true" />
        генератор идей
      </div>
      <div className="mt-4 flex gap-2">
        <input
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
          className="focus-ring min-w-0 flex-1 rounded-[7px] border border-white/10 bg-black/25 px-3 py-2 text-sm text-white"
        />
        <button
          type="button"
          onClick={generate}
          className="focus-ring rounded-[7px] border border-white/18 bg-white/[0.035] px-3 py-2 text-sm font-semibold text-amber-100/75 transition hover:bg-white/[0.06]"
        >
          {isPending ? "..." : "run"}
        </button>
      </div>
      <div className="mt-4 space-y-2">
        {ideas.map((idea) => (
          <p key={idea} className="rounded-[6px] border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-300">
            {idea}
          </p>
        ))}
      </div>
    </div>
  );
}
