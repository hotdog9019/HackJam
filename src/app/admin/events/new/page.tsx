import Link from "next/link";
import { getServerSession } from "next-auth";
import { ArrowLeft, CalendarDays, LockKeyhole, Rows3 } from "lucide-react";
import { createEventFromTemplate } from "@/app/actions";
import { AdminActionForm } from "@/components/admin/action-form";
import { AppShell } from "@/components/app-shell";
import { SelectListbox } from "@/components/form/select-listbox";
import { Badge, IconButtonLink, Panel, SectionTitle } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import { eventTemplateKinds, eventTemplateLabels } from "@/lib/domain";
import { getEventTemplate } from "@/lib/event-organization";

function toDateTimeLocal(date: Date) {
  const offset = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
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

export default async function NewEventPage() {
  const session = await getServerSession(authOptions);
  const canManage = session?.user?.role === "ADMIN" || session?.user?.role === "ORGANIZER";
  const now = new Date();
  const start = addHours(now, 24);
  const end = addHours(start, 72);

  return (
    <AppShell>
      <div className="space-y-5">
        <Panel className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral">admin</Badge>
                <Badge tone="neutral">event builder</Badge>
              </div>
              <h1 className="mt-7 text-4xl font-semibold leading-none text-white sm:text-6xl">Новый ивент</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-stone-400">
                Шаблон задает стартовые треки, этапы и критерии. Все можно менять после создания.
              </p>
            </div>
            <IconButtonLink href="/admin" label="Админка" icon={ArrowLeft} />
          </div>
        </Panel>

        {!canManage ? (
          <Panel className="p-5">
            <SectionTitle eyebrow="access" title="Нужна роль организатора" />
            <p className="mt-4 text-sm text-stone-400">
              Войди под `admin@hackjam.dev` или назначь роль `ORGANIZER`.
            </p>
          </Panel>
        ) : (
          <section className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <Panel className="p-5">
              <SectionTitle eyebrow="create" title="Параметры запуска" />
              <AdminActionForm action={createEventFromTemplate} submitLabel="Создать ивент" redirectToResultSlug className="mt-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <SelectListbox
                    name="templateKind"
                    label="Шаблон"
                    defaultValue="GAME_JAM"
                    options={eventTemplateKinds.map((kind) => ({ value: kind, label: eventTemplateLabels[kind] }))}
                  />
                  <SelectListbox
                    name="visibility"
                    label="Видимость"
                    defaultValue="PUBLIC"
                    options={[
                      { value: "PUBLIC", label: "Public" },
                      { value: "PRIVATE", label: "Private" },
                    ]}
                  />
                  <Field label="Название">
                    <input name="title" className={inputClass} defaultValue="Build Jam 72" />
                  </Field>
                  <Field label="Slug">
                    <input name="slug" className={inputClass} placeholder="build-jam-72" />
                  </Field>
                  <Field label="Старт">
                    <input name="startsAt" type="datetime-local" className={inputClass} defaultValue={toDateTimeLocal(start)} />
                  </Field>
                  <Field label="Финал">
                    <input name="endsAt" type="datetime-local" className={inputClass} defaultValue={toDateTimeLocal(end)} />
                  </Field>
                  <Field label="Закрытие регистрации">
                    <input name="registrationClosesAt" type="datetime-local" className={inputClass} defaultValue={toDateTimeLocal(addHours(start, -2))} />
                  </Field>
                  <Field label="Invite-code">
                    <input name="inviteCode" className={inputClass} placeholder="private-beta" autoComplete="off" />
                  </Field>
                </div>
                <Field label="Email-домены для private">
                  <textarea
                    name="allowedEmailDomains"
                    className={`${inputClass} min-h-20 resize-y`}
                    placeholder="mirea.ru, company.dev"
                  />
                </Field>
              </AdminActionForm>
            </Panel>

            <div className="space-y-5">
              <Panel className="p-5">
                <SectionTitle eyebrow="templates" title="Стартовый набор" />
                <div className="mt-5 space-y-3">
                  {eventTemplateKinds.map((kind) => {
                    const template = getEventTemplate(kind);
                    return (
                      <div key={kind} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                        <p className="font-semibold text-white">{eventTemplateLabels[kind]}</p>
                        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                          <span className="rounded-[6px] border border-white/10 px-2 py-1 mono text-xs text-stone-300">
                            {template.tracks.length} tracks
                          </span>
                          <span className="rounded-[6px] border border-white/10 px-2 py-1 mono text-xs text-stone-300">
                            {template.stages.length} stages
                          </span>
                          <span className="rounded-[6px] border border-white/10 px-2 py-1 mono text-xs text-stone-300">
                            {template.maxTeamSize} max
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>

              <Panel className="p-5">
                <SectionTitle eyebrow="private" title="Доступ" />
                <div className="mt-5 grid gap-3">
                  {[
                    [LockKeyhole, "Private: invite-code или домен почты"],
                    [Rows3, "Tracks: игра, арт, звук или свой набор"],
                    [CalendarDays, "Stages: питч, прототип, финал"],
                  ].map(([Icon, label]) => (
                    <div key={label as string} className="flex items-center gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                      <Icon className="text-stone-300" size={16} aria-hidden="true" />
                      <span className="text-sm text-stone-300">{label as string}</span>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </section>
        )}

        <Link href="/admin" className="focus-ring inline-flex rounded-[7px] text-sm text-stone-400 hover:text-white">
          Назад к панели
        </Link>
      </div>
    </AppShell>
  );
}
