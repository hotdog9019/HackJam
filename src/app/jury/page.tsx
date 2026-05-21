import { CheckCircle2, Trophy } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Metric, Panel, SectionTitle } from "@/components/ui";
import { juryQueue } from "@/lib/demo-data";

export default function JuryPage() {
  return (
    <AppShell>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Panel className="p-5">
          <SectionTitle eyebrow="jury desk" title="Кабинет жюри" />
          <div className="mt-5 space-y-4">
            {juryQueue.map((job) => (
              <div key={job.project} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-white">{job.project}</p>
                    <p className="mono mt-1 text-xs text-slate-500">{job.criteria}</p>
                  </div>
                  <Badge tone={job.progress > 70 ? "green" : "orange"}>{job.progress}%</Badge>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  {["impact", "tech", "ux", "pitch"].map((criterion) => (
                    <label key={criterion} className="block rounded-[7px] border border-white/10 bg-black/20 p-3">
                      <span className="mono text-xs text-slate-500">{criterion}</span>
                      <input className="focus-ring mt-2 w-full rounded-[6px] border border-white/10 bg-white/[0.04] px-2 py-2 text-sm text-white" defaultValue="8" />
                    </label>
                  ))}
                </div>
                <button className="focus-ring mt-4 inline-flex items-center gap-2 rounded-[7px] border border-white/18 bg-stone-100/10 px-4 py-2 text-sm font-semibold text-stone-100">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  сохранить оценку
                </button>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-5">
          <Metric label="проектов в очереди" value={String(juryQueue.length)} accent="cyan" />
          <Metric label="средний score" value="8.6" accent="green" />
          <Panel className="p-5">
            <Trophy className="text-stone-300" size={24} aria-hidden="true" />
            <p className="mt-3 font-semibold text-white">ReputationLedger</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">Очки участника пишутся отдельными событиями: оценка, победа, бейдж, лайк, штраф модерации.</p>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
