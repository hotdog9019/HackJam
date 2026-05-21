import Link from "next/link";
import { Search, Users, Zap } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, IconButtonLink, Panel } from "@/components/ui";
import { people, teams } from "@/lib/demo-data";

export default function TeamsPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <section className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <Panel className="p-6 sm:p-8">
            <Badge tone="cyan">TEAM FINDER</Badge>
            <h1 className="mt-8 text-5xl font-semibold leading-none text-white sm:text-7xl">
              FIND SQUAD
            </h1>
            <div className="mt-8 flex min-h-12 max-w-xl items-center gap-3 rounded-[7px] border border-white/[0.08] bg-black/25 px-4 text-slate-400">
              <Search size={17} aria-hidden="true" />
              <span className="mono text-sm">frontend / godot / backend / design</span>
            </div>
          </Panel>

          <Panel className="p-5">
            <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">online</p>
            <p className="mono mt-6 text-6xl font-semibold text-stone-100">{people.length}</p>
            <p className="mt-2 text-sm text-slate-500">кандидата сейчас</p>
            <div className="mt-8">
              <IconButtonLink href="/profile/alisa-dev" label="Профиль" icon={Users} primary />
            </div>
          </Panel>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {teams.map((team) => (
            <Link
              key={team.slug}
              href={`/events/${team.eventSlug}`}
              className="focus-ring rounded-[8px] border border-white/[0.075] bg-[#0d0d0c]/78 p-5 transition hover:border-white/20"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xl font-semibold text-white">{team.name}</p>
                <Badge tone="cyan">{team.match}%</Badge>
              </div>
              <div className="mt-14 flex flex-wrap gap-2">
                {team.neededRoles.map((role) => (
                  <Badge key={role} tone="orange">{role}</Badge>
                ))}
              </div>
            </Link>
          ))}
        </section>

        <Panel className="p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">people</p>
            <Users size={16} className="text-stone-400" aria-hidden="true" />
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {people.map((person) => (
              <Link
                key={person.handle}
                href={`/profile/${person.handle}`}
                className="focus-ring rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4 transition hover:border-white/18"
              >
                <p className="font-semibold text-white">{person.name}</p>
                <p className="mono mt-1 text-xs text-stone-100">@{person.handle}</p>
                <p className="mono mt-8 text-xs text-slate-500">{person.skills.slice(0, 2).join(" / ")}</p>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <Zap className="text-stone-300" size={16} aria-hidden="true" />
            <span>Рекомендации считаются по ролям, навыкам и доступности.</span>
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
