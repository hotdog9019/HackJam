import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";

type Tone = "cyan" | "green" | "orange" | "red" | "neutral";

const toneClass: Record<Tone, string> = {
  cyan: "border-violet-200/18 bg-violet-200/[0.055] text-violet-100/85",
  green: "border-stone-200/16 bg-stone-200/[0.045] text-stone-100/85",
  orange: "border-amber-100/16 bg-amber-100/[0.045] text-amber-100/80",
  red: "border-red-200/16 bg-red-200/[0.05] text-red-100/80",
  neutral: "border-stone-200/12 bg-white/[0.025] text-stone-300",
};

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: Tone }) {
  return (
    <span className={clsx("inline-flex items-center rounded-[6px] border px-2 py-1 text-xs font-medium", toneClass[tone])}>
      {children}
    </span>
  );
}

export function Panel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("rounded-[8px] border border-white/[0.08] bg-[#0d0d0c]/84 shadow-[0_0_0_1px_rgba(255,255,255,0.025)]", className)}>
      {children}
    </section>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  actionHref,
  actionLabel,
}: {
  eyebrow?: string;
  title: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">{eyebrow}</p> : null}
        <h2 className="mt-1 text-xl font-semibold text-white">{title}</h2>
      </div>
      {actionHref && actionLabel ? (
        <Link
          href={actionHref}
          className="focus-ring inline-flex items-center gap-2 rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-200 transition hover:border-white/25 hover:bg-white/[0.035]"
        >
          {actionLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

export function IconButtonLink({
  href,
  label,
  icon: Icon,
  primary = false,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border px-4 text-sm font-semibold transition",
        primary
          ? "border-white bg-stone-100 text-black hover:bg-white"
          : "border-white/10 bg-white/[0.025] text-stone-100 hover:border-white/25 hover:bg-white/[0.035]",
      )}
    >
      <Icon size={17} aria-hidden="true" />
      {label}
    </Link>
  );
}

export function Metric({
  label,
  value,
  accent = "cyan",
}: {
  label: string;
  value: string;
  accent?: Tone;
}) {
  const accentText = {
    cyan: "text-violet-100/85",
    green: "text-stone-100",
    orange: "text-amber-100/80",
    red: "text-red-100/80",
    neutral: "text-slate-100",
  }[accent];

  return (
    <div className="rounded-[8px] border border-white/[0.07] bg-white/[0.025] p-4">
      <p className={clsx("mono text-xl font-semibold", accentText)}>{value}</p>
      <p className="mt-1 text-sm text-slate-400">{label}</p>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone: Tone =
    status.includes("LIVE") || status.includes("APPROVED") || status.includes("PAID")
      ? "green"
      : status.includes("RUNNING") || status.includes("UNDER") || status.includes("AWAITING")
        ? "orange"
        : status.includes("REJECTED") || status.includes("FAILED")
          ? "red"
          : "cyan";

  return <Badge tone={tone}>{status}</Badge>;
}
