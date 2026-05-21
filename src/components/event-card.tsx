import Link from "next/link";
import { CalendarDays, Gamepad2, Users } from "lucide-react";
import { eventKindLabels } from "@/lib/domain";
import type { DemoEvent } from "@/lib/demo-data";
import { Badge, Panel, StatusPill } from "@/components/ui";

export function EventCard({ event }: { event: DemoEvent }) {
  return (
    <Panel className="p-5 transition hover:border-white/18 hover:bg-white/[0.035]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <Badge tone={event.kind === "QUICK_JAM" ? "orange" : "cyan"}>{eventKindLabels[event.kind]}</Badge>
            <StatusPill status={event.status} />
          </div>
          <Link href={`/events/${event.slug}`} className="focus-ring rounded-[6px] text-lg font-semibold text-white hover:text-stone-100">
            {event.title}
          </Link>
          <p className="mt-2 text-sm leading-6 text-slate-400">{event.tagline}</p>
        </div>
        <Gamepad2 className="mt-1 shrink-0 text-stone-400" size={22} aria-hidden="true" />
      </div>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-400">
        <span className="inline-flex items-center gap-2">
          <Users size={15} className="text-stone-300" aria-hidden="true" />
          {event.participants} участников
        </span>
        <span className="inline-flex items-center gap-2">
          <CalendarDays size={15} className="text-stone-300" aria-hidden="true" />
          {event.teams} команд
        </span>
        <span className="mono text-amber-100/75">{event.prize}</span>
      </div>
    </Panel>
  );
}
