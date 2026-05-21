import Link from "next/link";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { WallFeed } from "@/components/wall/wall-feed";
import { Badge, IconButtonLink, Panel, SectionTitle } from "@/components/ui";
import { getEventWall } from "@/lib/wall-data";

export default async function EventWallPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const wall = await getEventWall(slug);
  const role = wall.session?.user?.role;
  const canPin = role === "ADMIN" || role === "ORGANIZER";

  return (
    <AppShell>
      <div className="space-y-5">
        <Panel className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral">event wall</Badge>
                {wall.persisted ? <Badge tone="green">live</Badge> : <Badge tone="orange">demo</Badge>}
              </div>
              <h1 className="mt-8 text-5xl font-semibold leading-none text-white sm:text-7xl">
                {wall.event.title}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-stone-400">{wall.event.tagline}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <IconButtonLink href={`/events/${slug}`} label="Событие" icon={ArrowLeft} />
              <Link
                href="#wall"
                className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-white bg-stone-100 px-4 text-sm font-semibold text-black transition hover:bg-white"
              >
                <MessageSquare size={17} aria-hidden="true" />
                Стена
              </Link>
            </div>
          </div>
        </Panel>

        <section id="wall" className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <WallFeed
            eventSlug={slug}
            posts={wall.posts}
            canPost={Boolean(wall.session?.user?.id)}
            canPin={canPin}
            persisted={wall.persisted}
          />

          <Panel className="h-fit p-5">
            <SectionTitle eyebrow="wall" title="Правила стены" />
            <div className="mt-5 space-y-3">
              {["Пиши коротко и по делу.", "Ищи людей в комментариях.", "Закрепы доступны организаторам.", "Лайки считаются один раз."].map((item, index) => (
                <div key={item} className="grid grid-cols-[28px_1fr] gap-3 rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                  <span className="mono text-stone-500">0{index + 1}</span>
                  <span className="text-sm text-stone-300">{item}</span>
                </div>
              ))}
            </div>
          </Panel>
        </section>
      </div>
    </AppShell>
  );
}
