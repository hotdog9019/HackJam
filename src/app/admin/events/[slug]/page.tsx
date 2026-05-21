import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, CalendarDays, Eye, Plus, ShieldCheck, Users } from "lucide-react";
import { assignEventJudge, updateEventAccess, upsertEventStage, upsertEventTrack } from "@/app/actions";
import { AdminActionForm } from "@/components/admin/action-form";
import { AppShell } from "@/components/app-shell";
import { SelectListbox } from "@/components/form/select-listbox";
import { Badge, IconButtonLink, Panel, SectionTitle, StatusPill } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import { eventKindLabels, eventTemplateLabels, eventVisibilityLabels } from "@/lib/domain";
import { prisma } from "@/lib/prisma";

function toDateTimeLocal(date: Date) {
  const offset = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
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

const inputClass = "focus-ring w-full rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2.5 text-sm text-white placeholder:text-stone-500";

export default async function AdminEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getServerSession(authOptions);
  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      tracks: { orderBy: [{ sortOrder: "asc" }, { title: "asc" }] },
      stages: { orderBy: [{ sortOrder: "asc" }, { startsAt: "asc" }] },
      judgeAssignments: {
        orderBy: { createdAt: "desc" },
        include: {
          judge: { include: { profile: true } },
          track: true,
        },
      },
      _count: {
        select: {
          registrations: true,
          teams: true,
          projects: true,
        },
      },
    },
  });

  if (!event) {
    notFound();
  }

  const canManage =
    session?.user?.role === "ADMIN" ||
    (session?.user?.role === "ORGANIZER" && (!event.organizerId || event.organizerId === session.user.id));

  const judges = canManage
    ? await prisma.user.findMany({
        where: { role: { in: ["JURY", "ORGANIZER", "ADMIN"] } },
        include: { profile: true },
        orderBy: [{ role: "asc" }, { name: "asc" }],
      })
    : [];

  return (
    <AppShell>
      <div className="space-y-5">
        <Panel className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral">{eventKindLabels[event.kind]}</Badge>
                <Badge tone="neutral">{eventTemplateLabels[event.templateKind]}</Badge>
                <Badge tone="neutral">{eventVisibilityLabels[event.visibility]}</Badge>
                <StatusPill status={event.status} />
              </div>
              <h1 className="mt-7 text-4xl font-semibold leading-none text-white sm:text-6xl">{event.title}</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-stone-400">{event.tagline}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <IconButtonLink href="/admin" label="Админка" icon={ArrowLeft} />
              <IconButtonLink href={`/events/${event.slug}`} label="Публичная" icon={Eye} primary />
            </div>
          </div>
        </Panel>

        {!canManage ? (
          <Panel className="p-5">
            <SectionTitle eyebrow="access" title="Нет доступа к управлению" />
            <p className="mt-4 text-sm text-stone-400">Это событие может менять только организатор или администратор.</p>
          </Panel>
        ) : (
          <>
            <section className="grid gap-5 md:grid-cols-3">
              {[
                ["регистрации", event._count.registrations],
                ["команды", event._count.teams],
                ["проекты", event._count.projects],
              ].map(([label, value]) => (
                <Panel key={label as string} className="p-4">
                  <p className="mono text-2xl font-semibold text-white">{value as number}</p>
                  <p className="mt-1 text-sm text-stone-400">{label as string}</p>
                </Panel>
              ))}
            </section>

            <section className="grid gap-5 lg:grid-cols-[0.82fr_1.18fr]">
              <Panel className="p-5">
                <SectionTitle eyebrow="access" title="Приватность" />
                <AdminActionForm action={updateEventAccess} submitLabel="Сохранить доступ" className="mt-5">
                  <input type="hidden" name="eventSlug" value={event.slug} />
                  <SelectListbox
                    name="visibility"
                    label="Видимость"
                    defaultValue={event.visibility}
                    options={[
                      { value: "PUBLIC", label: "Public" },
                      { value: "PRIVATE", label: "Private" },
                    ]}
                  />
                  <Field label="Новый invite-code">
                    <input name="inviteCode" className={inputClass} placeholder={event.inviteCodeHash ? "уже задан" : "private-beta"} autoComplete="off" />
                  </Field>
                  <Field label="Email-домены">
                    <textarea
                      name="allowedEmailDomains"
                      className={`${inputClass} min-h-20 resize-y`}
                      defaultValue={event.allowedEmailDomains.join(", ")}
                      placeholder="mirea.ru, company.dev"
                    />
                  </Field>
                </AdminActionForm>
              </Panel>

              <Panel className="p-5">
                <SectionTitle eyebrow="tracks" title="Треки" />
                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  {event.tracks.map((track) => (
                    <div key={track.id} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                      <p className="font-semibold text-white">{track.title}</p>
                      <p className="mt-2 text-sm leading-5 text-stone-400">{track.description}</p>
                      <p className="mono mt-4 text-xs text-stone-500">{track.tags.join(" / ") || track.slug}</p>
                    </div>
                  ))}
                </div>
                <AdminActionForm action={upsertEventTrack} submitLabel="Добавить трек" className="mt-5 rounded-[8px] border border-white/[0.07] bg-white/[0.02] p-4">
                  <input type="hidden" name="eventSlug" value={event.slug} />
                  <div className="grid gap-3 md:grid-cols-2">
                    <Field label="Название">
                      <input name="title" className={inputClass} placeholder="AI track" />
                    </Field>
                    <Field label="Slug">
                      <input name="slug" className={inputClass} placeholder="ai-track" />
                    </Field>
                  </div>
                  <Field label="Описание">
                    <textarea name="description" className={`${inputClass} min-h-20 resize-y`} placeholder="Короткое описание трека" />
                  </Field>
                  <Field label="Tags">
                    <input name="tags" className={inputClass} placeholder="ai, backend, gameplay" />
                  </Field>
                </AdminActionForm>
              </Panel>
            </section>

            <section className="grid gap-5 lg:grid-cols-[1.18fr_0.82fr]">
              <Panel className="p-5">
                <SectionTitle eyebrow="stages" title="Этапы и дедлайны" />
                <div className="mt-5 space-y-3">
                  {event.stages.map((stage, index) => (
                    <div key={stage.id} className="grid gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3 sm:grid-cols-[34px_1fr_auto] sm:items-center">
                      <span className="mono text-stone-500">0{index + 1}</span>
                      <span>
                        <span className="block font-semibold text-white">{stage.title}</span>
                        <span className="mt-1 block text-sm text-stone-400">{stage.description}</span>
                      </span>
                      <span className="mono text-xs text-stone-400">
                        {stage.startsAt.toLocaleString("ru-RU")} / {stage.endsAt.toLocaleString("ru-RU")}
                      </span>
                    </div>
                  ))}
                </div>
                <AdminActionForm action={upsertEventStage} submitLabel="Добавить этап" className="mt-5 rounded-[8px] border border-white/[0.07] bg-white/[0.02] p-4">
                  <input type="hidden" name="eventSlug" value={event.slug} />
                  <div className="grid gap-3 md:grid-cols-2">
                    <Field label="Название">
                      <input name="title" className={inputClass} placeholder="Playtest" />
                    </Field>
                    <Field label="Slug">
                      <input name="slug" className={inputClass} placeholder="playtest" />
                    </Field>
                    <Field label="Начало">
                      <input name="startsAt" type="datetime-local" className={inputClass} defaultValue={toDateTimeLocal(event.startsAt)} />
                    </Field>
                    <Field label="Дедлайн">
                      <input name="endsAt" type="datetime-local" className={inputClass} defaultValue={toDateTimeLocal(event.endsAt)} />
                    </Field>
                  </div>
                  <Field label="Описание">
                    <textarea name="description" className={`${inputClass} min-h-20 resize-y`} placeholder="Что нужно сделать на этапе" />
                  </Field>
                  <label className="flex items-center gap-2 text-sm text-stone-300">
                    <input name="requiresSubmission" type="checkbox" className="size-4 accent-stone-100" />
                    Требует сабмит
                  </label>
                </AdminActionForm>
              </Panel>

              <Panel className="p-5">
                <SectionTitle eyebrow="jury" title="Судьи" />
                <div className="mt-5 space-y-3">
                  {event.judgeAssignments.length === 0 ? (
                    <p className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3 text-sm text-stone-400">
                      Судьи еще не назначены.
                    </p>
                  ) : (
                    event.judgeAssignments.map((assignment) => (
                      <div key={assignment.id} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                        <p className="font-semibold text-white">@{assignment.judge.profile?.handle ?? assignment.judge.name ?? "jury"}</p>
                        <p className="mono mt-2 text-xs text-stone-500">{assignment.track?.title ?? "all tracks"} / {assignment.status}</p>
                      </div>
                    ))
                  )}
                </div>
                <AdminActionForm action={assignEventJudge} submitLabel="Назначить" className="mt-5 rounded-[8px] border border-white/[0.07] bg-white/[0.02] p-4">
                  <input type="hidden" name="eventSlug" value={event.slug} />
                  <SelectListbox
                    name="judgeId"
                    label="Судья"
                    disabled={judges.length === 0}
                    options={judges.map((judge) => ({
                      value: judge.id,
                      label: `@${judge.profile?.handle ?? judge.email}`,
                      meta: judge.role,
                    }))}
                    placeholder="Нет судей"
                  />
                  <SelectListbox
                    name="trackId"
                    label="Трек"
                    defaultValue=""
                    options={[
                      { value: "", label: "all tracks" },
                      ...event.tracks.map((track) => ({ value: track.id, label: track.title })),
                    ]}
                  />
                  <Field label="Заметка">
                    <input name="note" className={inputClass} placeholder="gameplay / backend / pitch" />
                  </Field>
                  <div className="flex items-start gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                    <ShieldCheck className="mt-0.5 text-stone-300" size={16} aria-hidden="true" />
                    <p className="text-sm leading-5 text-stone-400">
                      Если судья уже участник, капитан или член команды этого ивента, назначение не сохранится.
                    </p>
                  </div>
                </AdminActionForm>
              </Panel>
            </section>
          </>
        )}

        <div className="flex flex-wrap gap-3">
          <Link href="/admin/events/new" className="focus-ring inline-flex items-center gap-2 rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-200 hover:border-white/25">
            <Plus size={16} aria-hidden="true" />
            Новый ивент
          </Link>
          <Link href={`/events/${event.slug}`} className="focus-ring inline-flex items-center gap-2 rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-200 hover:border-white/25">
            <Users size={16} aria-hidden="true" />
            Витрина события
          </Link>
          <Link href={`/api/events/${event.slug}/calendar`} className="focus-ring inline-flex items-center gap-2 rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-200 hover:border-white/25">
            <CalendarDays size={16} aria-hidden="true" />
            ICS
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
