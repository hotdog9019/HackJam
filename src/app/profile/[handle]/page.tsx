import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { Edit3, ExternalLink, GitBranch, MapPin, Star, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { GitProviderPanel } from "@/components/auth/git-provider-panel";
import { Badge, IconButtonLink, Panel } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import { roleLabels } from "@/lib/domain";
import { getProfileView } from "@/lib/profile-data";

function providerUrl(provider: string, login?: string | null) {
  if (!login) return null;
  if (provider === "github") return `https://github.com/${login}`;
  if (provider === "gitlab") return `https://gitlab.com/${login}`;
  if (provider === "gitverse") return `https://gitverse.ru/${login}`;
  return null;
}

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const session = await getServerSession(authOptions);
  const profile = await getProfileView(handle, session?.user?.id);
  if (!profile) notFound();

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <Panel className="p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">{roleLabels[profile.role]}</Badge>
              {profile.persisted ? <Badge tone="neutral">profile</Badge> : <Badge tone="orange">demo</Badge>}
              {profile.city ? <Badge tone="neutral">{profile.city}</Badge> : null}
            </div>
            <h1 className="mt-8 text-5xl font-semibold leading-none text-white sm:text-7xl">
              {profile.handle}
            </h1>
            <p className="mono mt-5 text-lg text-stone-100">{profile.name}</p>
            <p className="mt-5 max-w-2xl text-sm leading-6 text-stone-400">{profile.headline}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <IconButtonLink href="/teams" label="Команды" icon={Users} primary />
              {profile.isOwner ? <IconButtonLink href={`/profile/${profile.handle}/edit`} label="Редактировать" icon={Edit3} /> : null}
              {profile.links.slice(0, 2).map((link) => (
                <IconButtonLink key={link.href} href={link.href} label={link.label} icon={ExternalLink} />
              ))}
            </div>
          </Panel>

          <Panel className="p-5">
            <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">reputation</p>
            <p className="mono mt-6 text-6xl font-semibold text-stone-100">{profile.reputation}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              {profile.skills.slice(0, 8).map((skill) => (
                <Badge key={skill}>{skill}</Badge>
              ))}
            </div>
          </Panel>
        </section>

        <section className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr]">
          <div className="space-y-5">
            <Panel className="p-5">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">status</p>
              <p className="mt-6 text-2xl font-semibold text-white">{profile.availability}</p>
              {profile.bio ? <p className="mt-4 text-sm leading-6 text-stone-400">{profile.bio}</p> : null}
              {profile.city ? (
                <p className="mt-5 inline-flex items-center gap-2 text-sm text-stone-400">
                  <MapPin size={15} aria-hidden="true" />
                  {profile.city}
                </p>
              ) : null}
            </Panel>

            <Panel className="p-5">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">git</p>
              {profile.isOwner ? (
                <GitProviderPanel />
              ) : profile.gitAccounts.length > 0 ? (
                <div className="mt-5 space-y-3">
                  {profile.gitAccounts.map((account) => {
                    const href = providerUrl(account.provider, account.login);
                    const content = (
                      <>
                        <span className="flex items-center gap-2 text-sm font-semibold text-white">
                          <GitBranch size={16} aria-hidden="true" />
                          {account.provider}
                        </span>
                        <Badge tone="neutral">{account.login ?? account.status}</Badge>
                      </>
                    );

                    return href ? (
                      <a key={account.provider} href={href} className="focus-ring flex items-center justify-between gap-3 rounded-[7px] border border-white/10 bg-white/[0.035] p-3 transition hover:border-white/20">
                        {content}
                      </a>
                    ) : (
                      <div key={account.provider} className="flex items-center justify-between gap-3 rounded-[7px] border border-white/10 bg-white/[0.035] p-3">
                        {content}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-5 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3 text-sm text-stone-400">
                  Git-профили пока не подключены.
                </p>
              )}
            </Panel>
          </div>

          <Panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">portfolio</p>
              <Star size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {profile.projects.length === 0 ? (
                <p className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4 text-sm text-stone-400">
                  Проекты появятся после первой отправки.
                </p>
              ) : (
                profile.projects.map((project, index) => (
                  <Link
                    key={project.slug}
                    href={`/projects/${project.slug}`}
                    className="focus-ring grid grid-cols-[32px_1fr_auto] items-center gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] px-4 py-3 transition hover:border-white/18"
                  >
                    <span className="mono text-slate-500">0{index + 1}</span>
                    <span>
                      <span className="block font-semibold text-white">{project.title}</span>
                      <span className="mono text-xs text-stone-500">{project.eventTitle}{project.track ? ` / ${project.track}` : ""}</span>
                    </span>
                    <span className="mono text-stone-100">{project.score.toFixed(1)}</span>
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
