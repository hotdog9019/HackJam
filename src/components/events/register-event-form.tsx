"use client";

import { useState, useTransition } from "react";
import { registerForEvent } from "@/app/actions";

type RegisterResult = {
  eventSlug: string;
  status: string;
  error?: string;
};

export function RegisterEventForm({
  eventSlug,
  entryFeeKopecks,
  isPrivate,
}: {
  eventSlug: string;
  entryFeeKopecks: number;
  isPrivate: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<RegisterResult | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      setResult(await registerForEvent(null, formData));
    });
  }

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <input type="hidden" name="eventSlug" value={eventSlug} />
      <input type="hidden" name="entryFeeKopecks" value={entryFeeKopecks} />
      {isPrivate ? (
        <input
          name="inviteCode"
          className="focus-ring w-full rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2 text-sm text-white placeholder:text-stone-500"
          placeholder="invite-code"
          autoComplete="off"
        />
      ) : null}
      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex min-h-10 w-full items-center justify-center rounded-[7px] border border-white bg-stone-100 px-4 text-sm font-semibold text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "..." : "Зарегистрироваться"}
      </button>
      {result ? (
        <p className="rounded-[7px] border border-white/10 bg-white/[0.025] px-3 py-2 text-sm text-stone-300">
          {result.error ?? `Статус: ${result.status}`}
        </p>
      ) : null}
    </form>
  );
}
