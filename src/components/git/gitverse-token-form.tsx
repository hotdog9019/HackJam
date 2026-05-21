"use client";

import { useState, useTransition } from "react";
import { KeyRound } from "lucide-react";
import clsx from "clsx";
import { connectGitVerseToken } from "@/app/actions";

type ActionResult = {
  ok: boolean;
  message: string;
};

const inputClass = "focus-ring w-full rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2.5 text-sm text-white placeholder:text-stone-500";

export function GitVerseTokenForm() {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const nextResult = await connectGitVerseToken(null, formData);
      setResult(nextResult);
      if (nextResult.ok) {
        event.currentTarget.reset();
      }
    });
  }

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <label className="block">
        <span className="mb-2 block text-sm text-stone-300">Personal token</span>
        <input
          name="token"
          type="password"
          className={inputClass}
          placeholder="gvpat_..."
          autoComplete="off"
        />
      </label>
      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[7px] border border-white bg-stone-100 px-4 text-sm font-semibold text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        <KeyRound size={16} aria-hidden="true" />
        {isPending ? "..." : "Подключить GitVerse token"}
      </button>
      {result ? (
        <p
          className={clsx(
            "rounded-[7px] border px-3 py-2 text-sm",
            result.ok ? "border-white/10 bg-white/[0.025] text-stone-300" : "border-red-200/20 bg-red-200/[0.045] text-red-100",
          )}
        >
          {result.message}
        </p>
      ) : null}
    </form>
  );
}
