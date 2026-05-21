export const runtime = "nodejs";

import { prisma } from "@/lib/prisma";

function escapeIcs(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
}

function formatIcsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const now = new Date();
  const stamp = formatIcsDate(now);

  let events: string[] = [];

  try {
    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        stages: { orderBy: [{ sortOrder: "asc" }, { endsAt: "asc" }] },
      },
    });

    if (event) {
      events = event.stages.map((stage) =>
        [
          "BEGIN:VEVENT",
          `UID:${stage.id}@hackjam.local`,
          `DTSTAMP:${stamp}`,
          `DTSTART:${formatIcsDate(stage.endsAt)}`,
          `SUMMARY:${escapeIcs(`${event.title}: ${stage.title}`)}`,
          `DESCRIPTION:${escapeIcs(stage.description)}`,
          "END:VEVENT",
        ].join("\r\n"),
      );
    }
  } catch {
    events = [];
  }

  if (events.length === 0) {
    const deadline = new Date(now.getTime() + 72 * 60 * 60 * 1000);
    events = [
      [
        "BEGIN:VEVENT",
        `UID:${slug}@hackjam.local`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${formatIcsDate(deadline)}`,
        `SUMMARY:${escapeIcs(`HackJam deadline: ${slug}`)}`,
        "END:VEVENT",
      ].join("\r\n"),
    ];
  }

  return new Response(
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//HackJam//Deadlines//RU",
      ...events,
      "END:VCALENDAR",
    ].join("\r\n"),
    {
      headers: {
        "content-type": "text/calendar; charset=utf-8",
      },
    },
  );
}
