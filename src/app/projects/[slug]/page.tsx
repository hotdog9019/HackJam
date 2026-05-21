import Link from "next/link";
import { notFound } from "next/navigation";
import { Code2, GitBranch, Heart, Play, Radio, Trophy, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, IconButtonLink, Panel, StatusPill } from "@/components/ui";
import { getProjectDetail } from "@/lib/project-data";

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getProjectDetail(slug);
  if (!project) notFound();

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <Panel className="p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              <StatusPill status={project.status} />
              <StatusPill status={project.runtime} />
              {project.eventTitle ? <Badge tone="neutral">{project.eventTitle}</Badge> : null}
              {project.persisted ? <Badge tone="neutral">DB</Badge> : <Badge tone="orange">demo</Badge>}
            </div>
            <h1 className="mt-8 text-5xl font-semibold leading-none text-white sm:text-7xl">
              {project.title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-stone-400">{project.tagline}</p>
            <div className="mt-7 flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              {project.demoUrl ? <IconButtonLink href={project.demoUrl} label="Demo" icon={Play} primary /> : null}
              {project.repoUrl ? <IconButtonLink href={project.repoUrl} label="Repo" icon={GitBranch} /> : null}
            </div>
          </Panel>

          <Panel className="p-5">
            <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">score</p>
            <p className="mono mt-6 text-6xl font-semibold text-stone-100">{project.score.toFixed(1)}</p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              <div className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4">
                <Heart className="text-stone-300" size={18} aria-hidden="true" />
                <p className="mono mt-5 text-xl text-white">{project.likes}</p>
                <p className="mt-1 text-xs text-stone-500">likes</p>
              </div>
              <div className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4">
                <Users className="text-stone-300" size={18} aria-hidden="true" />
                <p className="mono mt-5 text-xl text-white">{project.teamMembers.length}</p>
                <p className="mt-1 text-xs text-stone-500">team</p>
              </div>
            </div>
          </Panel>
        </section>

        <Panel className="overflow-hidden">
          <div className="grid gap-0 lg:grid-cols-[1fr_320px]">
            <div className="relative min-h-[380px] bg-[#080807]">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.055)_1px,transparent_1px)] bg-[size:18px_18px]" />
              <div className="absolute inset-x-12 bottom-12 h-28 border border-white/10 bg-stone-100/[0.035]" />
              <div className="absolute left-[18%] top-[24%] h-8 w-20 bg-stone-100/55" />
              <div className="absolute left-[64%] top-[20%] h-12 w-12 bg-stone-400/24" />
              <div className="absolute left-[40%] top-[66%] h-8 w-28 bg-stone-300/16" />
              <div className="absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center border border-white/18 bg-stone-100/10">
                <Radio className="text-stone-100" size={34} aria-hidden="true" />
              </div>
              <p className="mono absolute left-5 top-5 rounded-[6px] border border-white/12 bg-black/60 px-3 py-2 text-xs text-stone-100">
                DEMO STAGE
              </p>
              <p className="mono absolute bottom-5 right-5 rounded-[6px] border border-white/14 bg-black/60 px-3 py-2 text-xs text-stone-100">
                {project.runtime}
              </p>
            </div>
            <div className="border-t border-white/[0.07] p-5 lg:border-l lg:border-t-0">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">artifacts</p>
              <div className="mt-5 space-y-3">
                {project.artifacts.map((item) => (
                  <div key={`${item.label}-${item.value}`} className="flex items-center gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                    <Code2 className="text-stone-300" size={16} aria-hidden="true" />
                    <span>
                      <span className="mono block text-xs text-stone-500">{item.label}</span>
                      <span className="block text-sm text-white">{item.value}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <Badge key={item}>{item}</Badge>
                ))}
              </div>
            </div>
          </div>
        </Panel>

        <section className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          <Panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">team</p>
              <Users size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {project.teamMembers.map((member) => (
                <div key={member} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                  <p className="font-semibold text-white">{member}</p>
                  <p className="mono mt-5 text-xs text-stone-500">{project.teamName}</p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-xs uppercase tracking-[0.18em] text-stone-400">changelog</p>
              <Trophy size={16} className="text-stone-400" aria-hidden="true" />
            </div>
            <div className="mt-5 space-y-3">
              {project.changelog.map((item, index) => (
                <div key={item} className="grid grid-cols-[32px_1fr] gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                  <span className="mono text-stone-500">0{index + 1}</span>
                  <span className="text-sm text-stone-300">{item}</span>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        <Panel className="p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Лайк", `/projects/${project.slug}`],
              ["Комментарий", `/projects/${project.slug}`],
              ["Оценка жюри", "/jury"],
            ].map(([action, href]) => (
              <Link key={action} href={href} className="focus-ring rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4 text-center text-sm font-semibold text-white transition hover:border-white/18">
                {action}
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
