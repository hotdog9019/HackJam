"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { KeyRound, Link2, Mail, UserRound } from "lucide-react";
import { registerUser, requestMagicLink } from "@/app/actions";

type Mode = "login" | "register" | "magic";

type ActionResponse = {
  ok: boolean;
  message: string;
  data?: { email?: string; magicUrl?: string };
};

type FieldProps = {
  id: string;
  name: string;
  label: string;
  type: string;
  placeholder?: string;
  icon: React.ReactNode;
};

const inputClass = "focus-ring w-full rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-3 text-white placeholder:text-stone-500 focus-visible:border-white/25";

const managerIgnoreProps = {
  "data-lpignore": "true",
  "data-1p-ignore": "true",
  "data-bwignore": "true",
  "data-form-type": "other",
  autoCapitalize: "none",
  autoCorrect: "off",
  spellCheck: false,
} as const;

function Field({ id, name, label, type, placeholder, icon }: FieldProps) {
  return (
    <div className="block" suppressHydrationWarning>
      <label htmlFor={id} className="mb-2 flex items-center gap-2 text-sm text-slate-300">
        {icon}
        {label}
      </label>
      <input
        id={id}
        name={name}
        className={inputClass}
        type={type}
        placeholder={placeholder}
        autoComplete="off"
        suppressHydrationWarning
        {...managerIgnoreProps}
      />
    </div>
  );
}

export function AuthPanel() {
  const [mode, setMode] = useState<Mode>("login");
  const [message, setMessage] = useState("");
  const [magicUrl, setMagicUrl] = useState("");
  const [isPending, startTransition] = useTransition();

  function setActionResult(result: ActionResponse) {
    setMessage(result.message);
    setMagicUrl(result.data?.magicUrl ?? "");
  }

  async function handleLogin(formData: FormData) {
    setMagicUrl("");
    const result = await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirect: false,
      callbackUrl: "/",
    });

    if (result?.ok) {
      window.location.href = result.url ?? "/";
      return;
    }

    setMessage("Не удалось войти. Проверь email и пароль.");
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      if (mode === "login") {
        await handleLogin(formData);
        return;
      }

      if (mode === "register") {
        const result = await registerUser(null, formData);
        setActionResult(result);

        if (result.ok) {
          const signInResult = await signIn("credentials", {
            email: String(formData.get("email") ?? ""),
            password: String(formData.get("password") ?? ""),
            redirect: false,
            callbackUrl: "/",
          });

          if (signInResult?.ok) {
            window.location.href = signInResult.url ?? "/";
          }
        }
        return;
      }

      const result = await requestMagicLink(null, formData);
      setActionResult(result);
    });
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["login", "Вход"],
          ["register", "Регистрация"],
          ["magic", "Magic-link"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setMode(value as Mode);
              setMessage("");
              setMagicUrl("");
            }}
            className={`focus-ring rounded-[7px] border px-3 py-2 text-xs font-semibold transition ${
              mode === value
                ? "border-white bg-stone-100 text-black"
                : "border-white/10 bg-white/[0.025] text-stone-300 hover:border-white/22"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form className="mt-5 space-y-4" onSubmit={onSubmit} autoComplete="off" suppressHydrationWarning>
        {mode === "register" ? (
          <>
            <Field id="auth-name" name="name" label="name" type="text" placeholder="Алиса Нестерова" icon={<UserRound size={15} aria-hidden="true" />} />
            <Field id="auth-handle" name="handle" label="handle" type="text" placeholder="alisa-dev" icon={<Link2 size={15} aria-hidden="true" />} />
          </>
        ) : null}

        <Field id="auth-email" name="email" label="email" type="email" placeholder="you@hackjam.dev" icon={<Mail size={15} aria-hidden="true" />} />

        {mode !== "magic" ? (
          <Field id="auth-password" name="password" label="password" type="password" placeholder={mode === "register" ? "HackJam123!" : ""} icon={<KeyRound size={15} aria-hidden="true" />} />
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="focus-ring inline-flex w-full items-center justify-center rounded-[7px] border border-white/30 bg-stone-100 px-4 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "..." : mode === "login" ? "Войти" : mode === "register" ? "Создать аккаунт" : "Получить ссылку"}
        </button>
      </form>

      {message ? (
        <p className="mt-4 rounded-[7px] border border-white/10 bg-white/[0.025] px-3 py-2 text-sm text-stone-300">
          {message}
        </p>
      ) : null}

      {magicUrl ? (
        <a
          href={magicUrl}
          className="focus-ring mt-3 block rounded-[7px] border border-white/12 bg-white/[0.035] px-3 py-2 text-sm font-semibold text-white transition hover:border-white/24"
        >
          Открыть dev magic-link
        </a>
      ) : null}
    </div>
  );
}
