import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ClipboardList, GitBranch, LockKeyhole, MessageSquare, Radio, Send, Trophy, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { RegisterEventForm } from "@/components/events/register-event-form";
import { Badge, IconButtonLink, Panel, StatusPill } from "@/components/ui";
import { eventKindLabels, eventTemplateLabels, eventVisibilityLabels } from "@/lib/domain";
import { getEventDetail } from "@/lib/event-data";

function ArenaPreview({ label }: { label: string }) {
  return (
    <div className="relative min-h-[280px] overflow-hidden rounded-[8px] border border-white/12 bg-[#080807]">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.055)_1px,transparent_1px)] bg-[size:18px_18px]" />
      <div className="absolute inset-x-10 bottom-10 h-24 border border-white/10 bg-stone-100/[0.035]" />
      <div className="absolute left-[16%] top-[22%] h-8 w-16 bg-stone-100/55" />
      <div className="absolute left-[62%] top-[18%] h-10 w-10 bg-stone-400/24" />
      <div className="absolute left-[44%] top-[60%] h-7 w-24 bg-stone-300/16" />
      <div className="absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center border border-white/18 bg-stone-100/10">
        <Radio className="text-stone-100" size={30} aria-hidden="true" />
      </div>
      <p className="mono absolute left-5 top-5 rounded-[6px] border border-white/10 bg-black/55 px-3 py-2 text-xs text-stone-100">
        {label}
      </p>
    </div>
  );
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventDetail(slug);
  if (!event) notFound();

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
          <Panel className="p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">{eventKindLabels[event.kind]}</Badge>
              {event.templateKind ? <Badge tone="neutral">{eventTemplateLabels[event.templateKind]}</Badge> : null}
              <Badge tone="neutral">{eventVisibilityLabels[event.visibility]}</Badge>
              {event.persisted ? <Badge tone="neutral">DB</Badge> : <Badge tone="orange">demo</Badge>}
              <StatusPill status={event.status} />
            </div>
            <h1 className="mt-8 text-5xl font-semibold leading-none text-white sm:text-7xl">
              {event.title.toUpperCase()}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-stone-400">{event.tagline}</p>
            <div className="mt-7 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="mono text-xs uppercase tracking-[0.18em] text-stone-500">date</p>
                <p className="mono mt-1 text-xl text-stone-100">{event.startsAt.toLocaleDateString("ru-RU")}</p>
              </div>
              <div>
                <p className="mono text-xs uppercase tracking-[0.18em] text-stone-500">teams</p>
                <p className="mono mt-1 text-xl text-stone-100">{event.teamsCount}</p>
              </div>
              <div>
                <p className="mono text-xs uppercase tracking-[0.18em] text-stone-500">prize</p>
                <p className="mono mt-1 text-xl text-amber-100/75">{event.prize}</p>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <IconButtonLink href={`/events/${event.slug}/submit`} label="Подать проект" icon={Send} primary />
              <IconButtonLink href="/teams" label="Команда" icon={Users} />
              <IconButtonLink href={`/events/${event.slug}/wall`} label="Стена" icon={MessageSquare} />
              <IconButtonLink href={`/api/events/${event.slug}/calendar`} label="ICS" icon={CalendarDays} />
            </div>
          </Panel>

          <div className="space-y-5">
            <ArenaPreview label={event.theme} />
            <Panel className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">registration</p>
                {event.visibility === "PRIVATE" ? <LockKeyhole size={16} className="text-stone-400" aria-hidden="true" /> : <Users size={16} className="text-stone-400" aria-hidden="true" />}
              </div>
              {event.visibility === "PRIVATE" ? (
                <div className="mb-4 space-y-2">
                  <p className="text-sm text-stone-300">Нужен invite-code или email с разрешенного домена.</p>
                  <div className="flex flex-wrap gap-2">
                    {event.hasInviteCode ? <Badge tone="neutral">invite-code</Badge> : null}
                    {event.allowedEmailDomains.map((domain) => (
                      <Badge key={domain} tone="neutral">@{domain}</Badge>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mb-4 text-sm text-stone-300">Публичная регистрация открыта для участников.</p>
              )}
              {event.persisted ? (
                <RegisterEventForm eventSlug={event.slug} entryFeeKopecks={event.entryFeeKopecks} isPrivate={event.visibility === "PRIVATE"} />
              ) : (
                <p className="rounded-[7px] border border-white/10 bg-white/[0.025] px-3 py-2 text-sm text-stone-400">
                  Demo-событие: регистрация доступна после seed/DB.
                </p>
              )}
            </Panel>
          </div>
        </section>

        <section className="grid gap-3 md:grid-cols-3">
          {event.tracks.map((track) => (
            <Panel key={track.title} className="p-4">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-500">{track.title}</p>
              <p className="mt-7 text-sm text-stone-200">{track.label}</p>
              {track.tags.length > 0 ? <p className="mono mt-4 text-xs text-stone-500">{track.tags.join(" / ")}</p> : null}
            </Panel>
          ))}
        </section>

        <section className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <Panel className="p-5">
            <div className="flex items-center justify-between">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">stages</p>
              <CalendarDays size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {event.stages.map((stage, index) => (
                <div key={`${stage.title}-${stage.endsAt.toISOString()}`} className="grid grid-cols-[32px_1fr] gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                  <span className="mono text-stone-500">0{index + 1}</span>
                  <span>
                    <span className="block font-semibold text-white">{stage.title}</span>
                    <span className="mt-1 block text-sm text-stone-400">{stage.description}</span>
                    <span className="mono mt-2 block text-xs text-stone-500">{stage.endsAt.toLocaleString("ru-RU")}</span>
                  </span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">submission</p>
              <GitBranch size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ["GIT", "OAuth / verify"],
                ["FILES", "500 MiB"],
                ["RUNTIME", "container"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4">
                  <p className="mono text-sm text-white">{label}</p>
                  <p className="mono mt-8 text-xs text-stone-500">{value}</p>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        <section className="grid gap-5 lg:grid-cols-3">
          <Panel className="p-5">
            <div className="flex items-center justify-between">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">deadlines</p>
              <CalendarDays size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {event.deadlines.map((deadline, index) => (
                <div key={deadline.label} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                  <p className="mono text-xs text-stone-500">0{index + 1} / {deadline.date.toLocaleString("ru-RU")}</p>
                  <p className="mt-2 text-sm font-semibold text-white">{deadline.label}</p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">criteria</p>
              <ClipboardList size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 grid gap-3">
              {event.criteria.map((criterion) => (
                <div key={criterion.label} className="flex items-center justify-between rounded-[7px] border border-white/[0.07] bg-white/[0.025] px-3 py-3">
                  <span className="font-semibold text-white">{criterion.label}</span>
                  <span className="mono text-sm text-stone-300">{criterion.weight}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">rules</p>
              <Trophy size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {event.rules.map((rule, index) => (
                <div key={rule} className="grid grid-cols-[32px_1fr] gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                  <span className="mono text-stone-500">0{index + 1}</span>
                  <span className="text-sm text-stone-300">{rule}</span>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <Panel className="p-5">
            <div className="flex items-center justify-between">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">projects</p>
              <Trophy size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {event.projects.length === 0 ? (
                <p className="text-sm text-stone-500">Проекты появятся после submit.</p>
              ) : (
                event.projects.map((project, index) => (
                  <Link
                    key={project.slug}
                    href={`/projects/${project.slug}`}
                    className="focus-ring grid grid-cols-[32px_1fr_auto] items-center gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] px-4 py-3 transition hover:border-white/18"
                  >
                    <span className="mono text-stone-500">0{index + 1}</span>
                    <span>
                      <span className="block font-semibold text-white">{project.title}</span>
                      <span className="mono text-xs text-stone-500">{project.team}</span>
                    </span>
                    <span className="mono text-lg text-stone-100">{project.score.toFixed(1)}</span>
                  </Link>
                ))
              )}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">wall</p>
              <MessageSquare size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {event.threads.length === 0 ? (
                <Link href={`/events/${event.slug}/wall`} className="focus-ring block rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3 text-sm text-stone-400 transition hover:border-white/18">
                  Стена пустая. Открыть обсуждение.
                </Link>
              ) : (
                event.threads.map((thread) => (
                  <Link
                    key={thread.title}
                    href={`/events/${event.slug}/wall`}
                    className="focus-ring block rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3 transition hover:border-white/18"
                  >
                    <span className="block text-sm font-semibold text-white">{thread.title}</span>
                    <span className="mono mt-2 block text-xs text-stone-500">{thread.likes} likes / @{thread.handle}</span>
                  </Link>
                ))
              )}
            </div>
            <div className="mt-5 flex items-center justify-between">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">teams</p>
              <Users size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {event.teams.length === 0 ? (
                <Link href="/teams" className="focus-ring rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4 text-sm text-stone-400 transition hover:border-white/18">
                  Команды появятся после регистрации.
                </Link>
              ) : (
                event.teams.map((team) => (
                  <Link key={team.slug} href="/teams" className="focus-ring rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4 transition hover:border-white/18">
                    <p className="font-semibold text-white">{team.name}</p>
                    <p className="mono mt-8 text-xs text-stone-100">{team.members} members</p>
                  </Link>
                ))
              )}
            </div>
          </Panel>
        </section>
      </div>
    </AppShell>
  );
}
