"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { submitProject } from "@/app/actions";
import { SelectListbox } from "@/components/form/select-listbox";
import { RepoPicker } from "@/components/git/repo-picker";
import type { GitOAuthProvider } from "@/lib/git-oauth";

type SubmitResult = {
  ok: boolean;
  message: string;
  data?: {
    projectSlug?: string;
    verified?: boolean;
    verifyMethod?: string;
  };
};

type TrackOption = {
  slug: string;
  title: string;
};

type TeamOption = {
  id: string;
  name: string;
};

type ConnectedAccount = {
  provider: GitOAuthProvider;
  label: string;
  login?: string | null;
};

type ProviderLink = {
  provider: GitOAuthProvider;
  label: string;
  href: string;
  status: "connect" | "setup" | "connected";
};

const inputClass = "focus-ring w-full rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2.5 text-sm text-white placeholder:text-stone-500";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm text-stone-300">{label}</span>
      {children}
    </label>
  );
}

export function ProjectSubmitForm({
  eventSlug,
  tracks,
  teams,
  accounts,
  providerLinks,
}: {
  eventSlug: string;
  tracks: TrackOption[];
  teams: TeamOption[];
  accounts: ConnectedAccount[];
  providerLinks: ProviderLink[];
}) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<SubmitResult | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      setResult(await submitProject(null, formData));
    });
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <input type="hidden" name="eventSlug" value={eventSlug} />

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Project title">
          <input name="title" className={inputClass} placeholder="Trust Loop" />
        </Field>
        <SelectListbox
          name="track"
          label="Track"
          defaultValue={tracks[0]?.slug ?? ""}
          options={tracks.length === 0 ? [{ value: "", label: "general" }] : tracks.map((track) => ({ value: track.slug, label: track.title }))}
        />
      </div>

      <Field label="Tagline">
        <input name="tagline" className={inputClass} placeholder="Коротко: что делает проект и почему это важно" />
      </Field>

      <SelectListbox
        name="teamId"
        label="Team"
        defaultValue=""
        options={[
          { value: "", label: "solo / без команды" },
          ...teams.map((team) => ({ value: team.id, label: team.name })),
        ]}
      />

      <RepoPicker accounts={accounts} providerLinks={providerLinks} />

      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-white bg-stone-100 px-4 text-sm font-semibold text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Send size={16} aria-hidden="true" />
        {isPending ? "..." : "Отправить проект"}
      </button>

      {result ? (
        <div className="rounded-[7px] border border-white/10 bg-white/[0.025] px-3 py-2 text-sm text-stone-300">
          <p>{result.message}</p>
          {result.data?.projectSlug ? (
            <Link className="focus-ring mt-2 inline-flex rounded-[6px] text-white hover:text-stone-200" href={`/projects/${result.data.projectSlug}`}>
              Открыть проект
            </Link>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
