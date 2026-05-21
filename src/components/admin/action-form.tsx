"use client";

import { useState, useTransition, type ReactNode } from "react";
import clsx from "clsx";

type ActionResult = {
  ok: boolean;
  message: string;
  data?: unknown;
};

type AdminAction = (_state: unknown, formData: FormData) => Promise<ActionResult>;

export function AdminActionForm({
  action,
  children,
  submitLabel,
  className,
  redirectToResultSlug,
}: {
  action: AdminAction;
  children: ReactNode;
  submitLabel: string;
  className?: string;
  redirectToResultSlug?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const nextResult = await action(null, formData);
      setResult(nextResult);

      const data = nextResult.data as { slug?: string } | undefined;
      if (redirectToResultSlug && nextResult.ok && data?.slug) {
        window.location.href = `/admin/events/${data.slug}`;
      }
    });
  }

  return (
    <form className={clsx("space-y-4", className)} onSubmit={onSubmit}>
      {children}
      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex min-h-10 items-center justify-center rounded-[7px] border border-white bg-stone-100 px-4 text-sm font-semibold text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "..." : submitLabel}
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
