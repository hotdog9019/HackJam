"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";

export function MagicLogin({ token }: { token: string }) {
  const [message, setMessage] = useState(token ? "Проверяем magic-link..." : "Magic-link пустой или поврежден.");

  useEffect(() => {
    if (!token) {
      return;
    }

    signIn("credentials", {
      magicToken: token,
      redirect: false,
      callbackUrl: "/",
    }).then((result) => {
      if (result?.ok) {
        window.location.href = result.url ?? "/";
        return;
      }

      setMessage("Magic-link истек или уже был использован.");
    });
  }, [token]);

  return (
    <div className="rounded-[8px] border border-white/10 bg-white/[0.025] p-5 text-sm text-stone-300">
      {message}
    </div>
  );
}
