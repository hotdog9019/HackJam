import Link from "next/link";
import { getServerSession } from "next-auth";
import { CalendarDays, Plus, ShieldCheck, UploadCloud, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, IconButtonLink, Metric, Panel, SectionTitle, StatusPill } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import { eventKindLabels, eventTemplateLabels, eventVisibilityLabels } from "@/lib/domain";
import { prisma } from "@/lib/prisma";

async function getAdminEvents() {
  try {
    return await prisma.event.findMany({
      orderBy: [{ startsAt: "desc" }],
      include: {
        _count: {
          select: {
            registrations: true,
            teams: true,
            projects: true,
          },
        },
      },
      take: 8,
    });
  } catch {
    return [];
  }
}

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  const canManage = session?.user?.role === "ADMIN" || session?.user?.role === "ORGANIZER";
  const events = canManage ? await getAdminEvents() : [];
  const moderationCount = events.reduce((sum, event) => sum + event._count.projects, 0);

  return (
    <AppShell>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Panel className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <SectionTitle eyebrow="admin" title="Панель организатора" />
            {canManage ? <IconButtonLink href="/admin/events/new" label="Новый ивент" icon={Plus} primary /> : null}
          </div>

          {!canManage ? (
            <div className="mt-5 rounded-[8px] border border-white/[0.07] bg-white/[0.025] p-4">
              <p className="font-semibold text-white">Нужна роль организатора</p>
              <p className="mt-2 text-sm text-stone-400">Для теста войди как `admin@hackjam.dev` / `HackJam123!`.</p>
            </div>
          ) : events.length === 0 ? (
            <div className="mt-5 rounded-[8px] border border-white/[0.07] bg-white/[0.025] p-4">
              <p className="font-semibold text-white">Событий пока нет</p>
              <p className="mt-2 text-sm text-stone-400">Создай первый ивент из шаблона, чтобы включить треки, этапы и приватный доступ.</p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {events.map((event) => (
                <Link
                  key={event.slug}
                  href={`/admin/events/${event.slug}`}
                  className="focus-ring rounded-[8px] border border-white/10 bg-white/[0.035] p-4 transition hover:border-white/22 hover:bg-white/[0.05]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-white">{event.title}</p>
                      <p className="mt-2 text-sm text-stone-400">{event.theme ?? event.tagline}</p>
                    </div>
                    <StatusPill status={event.status} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="neutral">{eventKindLabels[event.kind]}</Badge>
                    <Badge tone="neutral">{eventTemplateLabels[event.templateKind]}</Badge>
                    <Badge tone="neutral">{eventVisibilityLabels[event.visibility]}</Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="neutral">{event._count.registrations} участников</Badge>
                    <Badge tone="neutral">{event._count.teams} команд</Badge>
                    <Badge tone="neutral">{event._count.projects} проектов</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Panel>

        <div className="space-y-5">
          <Metric label="события в базе" value={String(events.length)} accent="neutral" />
          <Metric label="проекты в очереди" value={String(moderationCount)} accent="orange" />
          <Panel className="p-5">
            <SectionTitle eyebrow="ops" title="Операции" />
            <div className="mt-4 space-y-3">
              {[
                [ShieldCheck, "Проверка судей на конфликт интересов"],
                [CalendarDays, "Этапы и дедлайны в ICS-feed"],
                [UploadCloud, "Сабмиты остаются с лимитом 500 MiB"],
                [Users, "Регистрация учитывает private access"],
              ].map(([Icon, label]) => (
                <div key={label as string} className="flex items-center gap-3 rounded-[7px] border border-white/10 bg-white/[0.035] p-3">
                  <Icon className="text-stone-300" size={16} aria-hidden="true" />
                  <p className="text-sm text-stone-300">{label as string}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
