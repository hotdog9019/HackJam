import Link from "next/link";
import { getServerSession } from "next-auth";
import { Code2, Gamepad2, Radio, ShieldCheck, Users } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { SignOutButton } from "@/components/auth/sign-out-button";

const navItems = [
  { href: "/", label: "События", icon: Radio },
  { href: "/teams", label: "Команды", icon: Users },
  { href: "/projects/trust-loop", label: "Проекты", icon: Gamepad2 },
];

export async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <div className="pixel-bg min-h-screen text-slate-100">
      <header className="sticky top-0 z-20 border-b border-white/8 bg-[#05070a]/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="focus-ring flex items-center gap-3 rounded-[7px]">
            <span className="grid size-9 place-items-center rounded-[6px] border border-white/18 bg-white/[0.055] text-stone-100">
              <Code2 size={18} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-semibold leading-none text-white">HackJam</span>
              <span className="mono text-[11px] uppercase tracking-[0.16em] text-stone-500">run / build / demo</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Главная навигация">
            {[
              ...navItems,
              ...(session?.user?.role === "ADMIN" || session?.user?.role === "ORGANIZER"
                ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
                : []),
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="focus-ring inline-flex items-center gap-2 rounded-[7px] px-3 py-2 text-sm text-slate-300 transition hover:bg-white/[0.04] hover:text-white"
              >
                <item.icon size={16} aria-hidden="true" />
                {item.label}
              </Link>
            ))}
          </nav>

          {session?.user?.id ? (
            <div className="flex items-center gap-2">
              <Link
                href={session.user.handle ? `/profile/${session.user.handle}` : "/auth"}
                className="focus-ring hidden rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-200 transition hover:border-white/25 hover:bg-white/[0.035] sm:inline-flex"
              >
                @{session.user.handle ?? "profile"}
              </Link>
              <SignOutButton />
            </div>
          ) : (
            <Link
              href="/auth"
              className="focus-ring rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-200 transition hover:border-white/25 hover:bg-white/[0.035]"
            >
              Войти
            </Link>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
    </div>
  );
}
