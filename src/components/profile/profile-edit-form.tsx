"use client";

import { useState, useTransition } from "react";
import { updateProfile } from "@/app/actions";
import type { ProfileLink, ProfileView } from "@/lib/profile-data";

type ActionResult = {
  ok: boolean;
  message: string;
  data?: { handle?: string };
};

const inputClass = "focus-ring w-full rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2.5 text-sm text-white placeholder:text-stone-500";

function getLink(links: ProfileLink[], label: string) {
  return links.find((link) => link.label.toLowerCase() === label)?.href ?? "";
}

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

export function ProfileEditForm({ profile }: { profile: ProfileView }) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const nextResult = await updateProfile(null, formData);
      setResult(nextResult);

      if (nextResult.ok && nextResult.data?.handle) {
        window.history.replaceState(null, "", `/profile/${nextResult.data.handle}/edit`);
      }
    });
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="handle">
          <input name="handle" className={inputClass} defaultValue={profile.handle} />
        </Field>
        <Field label="name">
          <input name="name" className={inputClass} defaultValue={profile.name} />
        </Field>
        <Field label="headline">
          <input name="headline" className={inputClass} defaultValue={profile.headline} />
        </Field>
        <Field label="city">
          <input name="city" className={inputClass} defaultValue={profile.city ?? ""} placeholder="Москва" />
        </Field>
      </div>

      <Field label="bio">
        <textarea name="bio" className={`${inputClass} min-h-28 resize-y`} defaultValue={profile.bio} placeholder="Коротко о себе, опыте и формате участия" />
      </Field>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="skills">
          <input name="skills" className={inputClass} defaultValue={profile.skills.join(", ")} placeholder="React, Godot, UX, sound" />
        </Field>
        <Field label="availability">
          <input name="availability" className={inputClass} defaultValue={profile.availability} placeholder="ищу команду / открыт к жюри" />
        </Field>
        <Field label="GitHub">
          <input name="github" className={inputClass} defaultValue={getLink(profile.links, "github")} placeholder="https://github.com/handle" />
        </Field>
        <Field label="GitLab">
          <input name="gitlab" className={inputClass} defaultValue={getLink(profile.links, "gitlab")} placeholder="https://gitlab.com/handle" />
        </Field>
        <Field label="LinkedIn">
          <input name="linkedin" className={inputClass} defaultValue={getLink(profile.links, "linkedin")} placeholder="https://linkedin.com/in/handle" />
        </Field>
        <Field label="Website">
          <input name="website" className={inputClass} defaultValue={getLink(profile.links, "website")} placeholder="https://portfolio.dev" />
        </Field>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex min-h-10 items-center justify-center rounded-[7px] border border-white bg-stone-100 px-4 text-sm font-semibold text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "..." : "Сохранить профиль"}
      </button>

      {result ? (
        <p className="rounded-[7px] border border-white/10 bg-white/[0.025] px-3 py-2 text-sm text-stone-300">
          {result.message}
        </p>
      ) : null}
    </form>
  );
}
