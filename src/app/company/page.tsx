import { Building2, CircleDollarSign, FileText } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Metric, Panel, SectionTitle, StatusPill } from "@/components/ui";
import { companyCases } from "@/lib/demo-data";

export default function CompanyPage() {
  return (
    <AppShell>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Panel className="p-5">
          <SectionTitle eyebrow="sponsor desk" title="Кейсы компаний и размещение" />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {companyCases.map((item) => (
              <div key={item.title} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-white">{item.title}</p>
                    <p className="mt-1 text-sm text-slate-400">{item.company}</p>
                  </div>
                  <StatusPill status={item.status} />
                </div>
                <p className="mono mt-4 text-lg text-amber-100/75">{item.budget}</p>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-5">
          <Metric label="размещений" value={String(companyCases.length)} accent="cyan" />
          <Metric label="paid" value="1" accent="green" />
          <Panel className="p-5">
            <CircleDollarSign className="text-stone-300" size={24} aria-hidden="true" />
            <p className="mt-3 font-semibold text-white">YooKassa adapter</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">До оплаты кейс или платная регистрация остаются в статусе AWAITING_PAYMENT.</p>
          </Panel>
        </div>
      </div>

      <Panel className="mt-5 p-5">
        <SectionTitle eyebrow="brief" title="Новый кейс" />
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            { icon: Building2, label: "компания", value: "профиль, контакты, бренд" },
            { icon: FileText, label: "задача", value: "бриф, данные, критерии" },
            { icon: CircleDollarSign, label: "оплата", value: "invoice + webhook" },
          ].map((item) => (
            <div key={item.label} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
              <item.icon className="text-stone-300" size={18} aria-hidden="true" />
              <p className="mt-3 font-semibold text-white">{item.label}</p>
              <Badge tone="cyan">{item.value}</Badge>
            </div>
          ))}
        </div>
      </Panel>
    </AppShell>
  );
}
