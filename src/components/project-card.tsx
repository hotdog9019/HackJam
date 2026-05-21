import Link from "next/link";
import { GitBranch, Heart, Radio } from "lucide-react";
import type { DemoProject } from "@/lib/demo-data";
import { Badge, Panel, StatusPill } from "@/components/ui";

export function ProjectCard({ project }: { project: DemoProject }) {
  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <StatusPill status={project.status} />
          <Link href={`/projects/${project.slug}`} className="focus-ring mt-3 block rounded-[6px] text-lg font-semibold text-white hover:text-stone-100">
            {project.title}
          </Link>
          <p className="mt-2 text-sm leading-6 text-slate-400">{project.tagline}</p>
        </div>
        <div className="rounded-[7px] border border-white/12 bg-white/[0.035] px-3 py-2 text-right">
          <p className="mono text-lg text-stone-100">{project.score}</p>
          <p className="text-xs text-stone-100/65">score</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {project.stack.map((item) => (
          <Badge key={item}>{item}</Badge>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
        <span className="inline-flex items-center gap-2">
          <Heart size={15} className="text-stone-300" aria-hidden="true" />
          {project.likes}
        </span>
        <span className="inline-flex items-center gap-2">
          <GitBranch size={15} className="text-stone-300" aria-hidden="true" />
          verified
        </span>
        <span className="inline-flex items-center gap-2">
          <Radio size={15} className="text-stone-300" aria-hidden="true" />
          {project.runtime}
        </span>
      </div>
    </Panel>
  );
}
