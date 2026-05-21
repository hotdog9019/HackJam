import Link from "next/link";
import {
  Building2,
  CalendarDays,
  Code2,
  Gamepad2,
  Radio,
  ShieldCheck,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, IconButtonLink, Panel, StatusPill } from "@/components/ui";
import { events, platformStats, projects, teams } from "@/lib/demo-data";

const activeEvent = events[0];

const modes = [
  { href: `/events/${activeEvent.slug}`, label: "Join", icon: Zap },
  { href: "/admin", label: "Host", icon: ShieldCheck },
  { href: "/company", label: "Case", icon: Building2 },
];

function PixelArena() {
  const blocks = [
    "left-[10%] top-[18%] h-8 w-14 bg-stone-200/30",
    "left-[27%] top-[32%] h-5 w-20 bg-violet-200/22",
    "left-[62%] top-[16%] h-10 w-10 bg-stone-400/28",
    "left-[74%] top-[46%] h-6 w-16 bg-slate-300/22",
    "left-[18%] top-[64%] h-12 w-12 bg-white/20",
    "left-[48%] top-[58%] h-8 w-24 bg-stone-300/18",
  ];

  return (
    <div className="relative min-h-[310px] overflow-hidden rounded-[8px] border border-white/10 bg-[#080807]">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:18px_18px]" />
      <div className="absolute inset-x-8 bottom-8 h-24 border border-white/10 bg-white/[0.025]" />
      <div className="absolute inset-x-14 bottom-14 h-12 border border-white/10 bg-black/35" />
      {blocks.map((className) => (
        <div key={className} className={`absolute ${className}`} />
      ))}
      <div className="absolute left-6 top-6 rounded-[6px] border border-white/12 bg-black/60 px-3 py-2">
        <p className="mono text-xs text-stone-300">ARENA: ONLINE</p>
      </div>
      <div className="absolute bottom-6 right-6 rounded-[6px] border border-white/12 bg-black/60 px-3 py-2 text-right">
        <p className="mono text-xs text-stone-300">BUILD / SHIP / WIN</p>
      </div>
      <div className="absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center border border-white/14 bg-white/[0.045]">
        <Gamepad2 className="text-stone-100" size={32} aria-hidden="true" />
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border border-white/[0.075] bg-white/[0.025] px-4 py-3">
      <p className="mono text-lg font-semibold text-stone-100">{value}</p>
      <p className="mt-1 text-xs text-stone-500">{label}</p>
    </div>
  );
}

export function Dashboard() {
  return (
    <AppShell>
      <div className="space-y-6">
        <section className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-[8px] border border-white/10 bg-[#0d0d0c]/84 p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">NEXT EVENT</Badge>
              <StatusPill status={activeEvent.status} />
            </div>

            <h1 className="mt-8 max-w-3xl text-5xl font-semibold leading-none text-white sm:text-7xl">
              BUILD JAM 72
            </h1>

            <div className="mt-6 flex flex-wrap items-end gap-6">
              <div>
                <p className="mono text-xs uppercase tracking-[0.18em] text-stone-500">date</p>
                <p className="mono mt-1 text-2xl text-stone-100">20-23 MAY</p>
              </div>
              <div>
                <p className="mono text-xs uppercase tracking-[0.18em] text-stone-500">mode</p>
                <p className="mono mt-1 text-2xl text-stone-100">72H / GAME</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <IconButtonLink href={`/events/${activeEvent.slug}`} label="Event" icon={Radio} primary />
              <IconButtonLink href="/teams" label="Teams" icon={Users} />
            </div>
          </div>

          <PixelArena />
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          {platformStats.slice(0, 3).map((stat) => (
            <MiniStat key={stat.label} label={stat.label} value={stat.value} />
          ))}
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {modes.map((mode) => (
            <Link
              key={mode.href}
              href={mode.href}
              className="focus-ring group rounded-[8px] border border-white/[0.075] bg-[#0d0d0c]/78 p-5 transition hover:border-white/22 hover:bg-white/[0.035]"
            >
              <mode.icon className="text-stone-200" size={22} aria-hidden="true" />
              <p className="mt-8 text-2xl font-semibold text-white">{mode.label}</p>
              <p className="mono mt-2 text-xs uppercase tracking-[0.16em] text-stone-500 group-hover:text-stone-200">
                open
              </p>
            </Link>
          ))}
        </section>

        <section className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <Panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">events</p>
              <CalendarDays size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {events.map((event) => (
                <Link
                  key={event.slug}
                  href={`/events/${event.slug}`}
                  className="focus-ring flex items-center justify-between gap-4 rounded-[7px] border border-white/[0.07] bg-white/[0.025] px-4 py-3 transition hover:border-white/20 hover:bg-white/[0.035]"
                >
                  <span>
                    <span className="block font-semibold text-white">{event.title}</span>
                    <span className="mono text-xs text-stone-500">{new Date(event.startsAt).toLocaleDateString("ru-RU")}</span>
                  </span>
                  <StatusPill status={event.status} />
                </Link>
              ))}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">scoreboard</p>
              <Trophy size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {projects.map((project, index) => (
                <Link
                  key={project.slug}
                  href={`/projects/${project.slug}`}
                  className="focus-ring grid grid-cols-[32px_1fr_auto] items-center gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] px-4 py-3 transition hover:border-white/20 hover:bg-white/[0.035]"
                >
                  <span className="mono text-stone-500">0{index + 1}</span>
                  <span>
                    <span className="block font-semibold text-white">{project.title}</span>
                    <span className="mono text-xs text-stone-500">{project.team}</span>
                  </span>
                  <span className="mono text-lg text-stone-100">{project.score}</span>
                </Link>
              ))}
            </div>
          </Panel>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <Panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">teams</p>
              <Users size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {teams.slice(0, 2).map((team) => (
                <Link key={team.slug} href="/teams" className="focus-ring rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4 transition hover:border-white/20 hover:bg-white/[0.035]">
                  <p className="font-semibold text-white">{team.name}</p>
                  <p className="mono mt-8 text-xs text-stone-400">{team.match}% match</p>
                </Link>
              ))}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">stack</p>
              <Code2 size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {["UPLOAD", "GIT", "RUNTIME"].map((item) => (
                <div key={item} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4">
                  <p className="mono text-sm text-white">{item}</p>
                  <p className="mono mt-8 text-xs text-stone-500">ready</p>
                </div>
              ))}
            </div>
          </Panel>
        </section>
      </div>
    </AppShell>
  );
}
