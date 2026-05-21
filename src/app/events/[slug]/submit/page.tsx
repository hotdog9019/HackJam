import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, GitBranch, LockKeyhole } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ProjectSubmitForm } from "@/components/projects/project-submit-form";
import { Badge, IconButtonLink, Panel, SectionTitle } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import { getEvent } from "@/lib/demo-data";
import { gitOAuthProviders, getGitProviderConfig, providerHasEnv, type GitOAuthProvider } from "@/lib/git-oauth";
import { prisma } from "@/lib/prisma";

function metadataLogin(metadata: unknown) {
  if (!metadata || typeof metadata !== "object") return null;
  const login = (metadata as { login?: unknown }).login;
  return typeof login === "string" ? login : null;
}

export default async function SubmitProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getServerSession(authOptions);
  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      tracks: { orderBy: [{ sortOrder: "asc" }, { title: "asc" }] },
      teams: session?.user?.id
        ? {
            where: {
              OR: [
                { captainId: session.user.id },
                { members: { some: { userId: session.user.id, status: "ACTIVE" } } },
              ],
            },
            orderBy: { name: "asc" },
          }
        : false,
    },
  });

  if (!event) {
    const demoEvent = getEvent(slug);
    if (!demoEvent) {
      notFound();
    }

    return (
      <AppShell>
        <div className="space-y-5">
          <Panel className="p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              <Badge tone="orange">demo-only</Badge>
              <Badge tone="neutral">{demoEvent.title}</Badge>
            </div>
            <h1 className="mt-7 text-4xl font-semibold leading-none text-white sm:text-6xl">Сабмит пока недоступен</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-stone-400">
              Это событие есть в demo-витрине, но еще не создано в PostgreSQL. Запусти seed или создай событие в админке.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <IconButtonLink href={`/events/${slug}`} label="Событие" icon={ArrowLeft} />
              <IconButtonLink href="/admin/events/new" label="Создать DB event" icon={GitBranch} primary />
            </div>
          </Panel>
        </div>
      </AppShell>
    );
  }

  const accounts = session?.user?.id
    ? await prisma.integrationAccount.findMany({
        where: { userId: session.user.id, kind: "GIT" },
        select: { provider: true, metadata: true },
        orderBy: { updatedAt: "desc" },
      })
    : [];

  const connectedAccounts = accounts
    .filter((account): account is typeof account & { provider: GitOAuthProvider } => gitOAuthProviders.includes(account.provider as GitOAuthProvider))
    .map((account) => {
      const provider = account.provider as GitOAuthProvider;
      return {
        provider,
        label: getGitProviderConfig(provider).label,
        login: metadataLogin(account.metadata),
      };
    });

  const providerLinks = gitOAuthProviders.map((provider) => {
    const connected = connectedAccounts.some((account) => account.provider === provider);
    const hasEnv = providerHasEnv(provider);
    return {
      provider,
      label: getGitProviderConfig(provider).label,
      href: `/api/integrations/git/${provider}/start?returnTo=${encodeURIComponent(`/events/${event.slug}/submit`)}`,
      status: connected ? "connected" as const : hasEnv ? "connect" as const : "setup" as const,
    };
  });

  return (
    <AppShell>
      <div className="space-y-5">
        <Panel className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral">submit</Badge>
                <Badge tone="neutral">{event.title}</Badge>
                {event.visibility === "PRIVATE" ? <Badge tone="neutral">private</Badge> : null}
              </div>
              <h1 className="mt-7 text-4xl font-semibold leading-none text-white sm:text-6xl">Отправка проекта</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-stone-400">
                Выбери подключенный репозиторий или вставь URL. OAuth-проверка подтвердит доступ автоматически.
              </p>
            </div>
            <IconButtonLink href={`/events/${event.slug}`} label="Событие" icon={ArrowLeft} />
          </div>
        </Panel>

        {!session?.user?.id ? (
          <Panel className="p-5">
            <SectionTitle eyebrow="auth" title="Нужен вход" />
            <p className="mt-4 text-sm text-stone-400">Сначала войди, затем можно будет выбрать репозиторий и отправить проект.</p>
            <Link href="/auth" className="focus-ring mt-5 inline-flex rounded-[7px] border border-white bg-stone-100 px-4 py-2 text-sm font-semibold text-black">
              Войти
            </Link>
          </Panel>
        ) : (
          <section className="grid gap-5 lg:grid-cols-[1fr_320px]">
            <Panel className="p-5">
              <ProjectSubmitForm
                eventSlug={event.slug}
                tracks={event.tracks.map((track) => ({ slug: track.slug, title: track.title }))}
                teams={event.teams.map((team) => ({ id: team.id, name: team.name }))}
                accounts={connectedAccounts}
                providerLinks={providerLinks}
              />
            </Panel>

            <div className="space-y-5">
              <Panel className="p-5">
                <SectionTitle eyebrow="git" title="Привязки" />
                <div className="mt-5 space-y-3">
                  {providerLinks.map((item) => (
                    <a key={item.provider} href={item.href} className="focus-ring flex items-center justify-between gap-3 rounded-[7px] border border-white/10 bg-white/[0.035] p-3 transition hover:border-white/20">
                      <span className="flex items-center gap-2 text-sm font-semibold text-white">
                        <GitBranch size={16} aria-hidden="true" />
                        {item.label}
                      </span>
                      <Badge tone="neutral">{item.status}</Badge>
                    </a>
                  ))}
                </div>
              </Panel>

              <Panel className="p-5">
                <SectionTitle eyebrow="access" title="Правила" />
                <div className="mt-5 space-y-3">
                  {[
                    event.visibility === "PRIVATE" ? "Private: нужен доступ через регистрацию, домен или роль." : "Public: отправка открыта после входа.",
                    "Repo URL: GitHub, GitLab или GitVerse.",
                    "Submission v1 создается сразу после отправки.",
                  ].map((item, index) => (
                    <div key={item} className="grid grid-cols-[28px_1fr] gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                      <span className="mono text-stone-500">0{index + 1}</span>
                      <span className="text-sm text-stone-300">{item}</span>
                    </div>
                  ))}
                </div>
                {event.visibility === "PRIVATE" ? <LockKeyhole className="mt-5 text-stone-500" size={18} aria-hidden="true" /> : null}
              </Panel>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
