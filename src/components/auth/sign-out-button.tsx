"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/" })}
      className="focus-ring rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-200 transition hover:border-white/25 hover:bg-white/[0.035]"
    >
      Выйти
    </button>
  );
}
