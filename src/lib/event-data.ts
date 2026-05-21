import { getEvent, getProjectsForEvent, teams as demoTeams, forumThreads, type DemoEvent } from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";

export type EventDetailProject = {
  slug: string;
  title: string;
  team: string;
  score: number;
};

export type EventDetailTeam = {
  slug: string;
  name: string;
  members: number;
  neededRoles: string[];
};

export type EventDetailThread = {
  title: string;
  likes: number;
  handle: string;
};

export type EventDetail = {
  persisted: boolean;
  slug: string;
  title: string;
  kind: "HACKATHON" | "GAME_JAM" | "QUICK_JAM";
  status: string;
  visibility: "PUBLIC" | "PRIVATE";
  templateKind?: "GAME_JAM" | "HACKATHON" | "CASE_CHAMPIONSHIP" | "DESIGN_SPRINT";
  tagline: string;
  theme: string;
  startsAt: Date;
  endsAt: Date;
  registrationClosesAt: Date;
  entryFeeKopecks: number;
  participants: number;
  teamsCount: number;
  projectsCount: number;
  prize: string;
  tracks: { title: string; label: string; tags: string[] }[];
  stages: { title: string; description: string; startsAt: Date; endsAt: Date; requiresSubmission: boolean }[];
  deadlines: { label: string; date: Date }[];
  criteria: { label: string; weight: string }[];
  rules: string[];
  projects: EventDetailProject[];
  teams: EventDetailTeam[];
  threads: EventDetailThread[];
  allowedEmailDomains: string[];
  hasInviteCode: boolean;
};

function parseCriteria(value: unknown): { label: string; weight: string }[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const candidate = item as { label?: unknown; weight?: unknown };
      if (typeof candidate.label !== "string") {
        return null;
      }

      const weight = typeof candidate.weight === "number" ? `${candidate.weight}%` : String(candidate.weight ?? "");
      return { label: candidate.label, weight };
    })
    .filter((item): item is { label: string; weight: string } => Boolean(item));
}

function fromDemo(event: DemoEvent): EventDetail {
  const projects = getProjectsForEvent(event.slug);
  const eventTeams = demoTeams.filter((team) => team.eventSlug === event.slug);

  return {
    persisted: false,
    slug: event.slug,
    title: event.title,
    kind: event.kind,
    status: event.status,
    visibility: "PUBLIC",
    tagline: event.tagline,
    theme: event.theme,
    startsAt: new Date(event.startsAt),
    endsAt: new Date(event.endsAt),
    registrationClosesAt: new Date(event.startsAt),
    entryFeeKopecks: 0,
    participants: event.participants,
    teamsCount: event.teams,
    projectsCount: event.projects,
    prize: event.prize,
    tracks: event.tracks.map((track) => ({ title: track.title, label: track.label, tags: [] })),
    stages: event.deadlines.map((deadline, index) => ({
      title: deadline.label,
      description: index === 0 ? "Стартовый контроль" : "Дедлайн этапа",
      startsAt: index === 0 ? new Date(event.startsAt) : new Date(event.deadlines[index - 1]?.date ?? event.startsAt),
      endsAt: new Date(deadline.date),
      requiresSubmission: index > 0,
    })),
    deadlines: event.deadlines.map((deadline) => ({ label: deadline.label, date: new Date(deadline.date) })),
    criteria: event.criteria,
    rules: event.rules,
    projects: projects.map((project) => ({
      slug: project.slug,
      title: project.title,
      team: project.team,
      score: project.score,
    })),
    teams: eventTeams.map((team) => ({
      slug: team.slug,
      name: team.name,
      members: team.members,
      neededRoles: team.neededRoles,
    })),
    threads: forumThreads.slice(0, 2).map((thread) => ({
      title: thread.title,
      likes: thread.likes,
      handle: thread.handle,
    })),
    allowedEmailDomains: [],
    hasInviteCode: false,
  };
}

export async function getEventDetail(slug: string): Promise<EventDetail | null> {
  try {
    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        tracks: { orderBy: [{ sortOrder: "asc" }, { title: "asc" }] },
        stages: { orderBy: [{ sortOrder: "asc" }, { startsAt: "asc" }] },
        projects: {
          take: 6,
          orderBy: [{ score: "desc" }, { updatedAt: "desc" }],
          include: { team: true },
        },
        teams: {
          take: 4,
          orderBy: { updatedAt: "desc" },
          include: { members: true },
        },
        threads: {
          take: 2,
          orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
          include: {
            author: { include: { profile: true } },
          },
        },
        _count: {
          select: {
            registrations: true,
            teams: true,
            projects: true,
          },
        },
      },
    });

    if (!event) {
      const demoEvent = getEvent(slug);
      return demoEvent ? fromDemo(demoEvent) : null;
    }

    const stages = event.stages.map((stage) => ({
      title: stage.title,
      description: stage.description,
      startsAt: stage.startsAt,
      endsAt: stage.endsAt,
      requiresSubmission: stage.requiresSubmission,
    }));

    return {
      persisted: true,
      slug: event.slug,
      title: event.title,
      kind: event.kind,
      status: event.status,
      visibility: event.visibility,
      templateKind: event.templateKind,
      tagline: event.tagline,
      theme: event.theme ?? "Тема откроется на старте",
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      registrationClosesAt: event.registrationClosesAt,
      entryFeeKopecks: event.entryFeeKopecks,
      participants: event._count.registrations,
      teamsCount: event._count.teams,
      projectsCount: event._count.projects,
      prize: event.sponsorFeeKopecks > 0 ? `${Math.round(event.sponsorFeeKopecks / 100).toLocaleString("ru-RU")} ₽` : "prize TBA",
      tracks: event.tracks.map((track) => ({
        title: track.title,
        label: track.description,
        tags: track.tags,
      })),
      stages,
      deadlines: stages.map((stage) => ({ label: stage.title, date: stage.endsAt })),
      criteria: parseCriteria(event.criteria),
      rules: [
        `Команда от ${event.minTeamSize} до ${event.maxTeamSize} участников.`,
        "Репозиторий и сабмит проходят проверку.",
        event.visibility === "PRIVATE" ? "Доступ по invite-code или домену почты." : "Регистрация открыта для всех участников.",
      ],
      projects: event.projects.map((project) => ({
        slug: project.slug,
        title: project.title,
        team: project.team?.name ?? "solo",
        score: project.score,
      })),
      teams: event.teams.map((team) => ({
        slug: team.slug,
        name: team.name,
        members: team.members.length,
        neededRoles: team.neededRoles,
      })),
      threads: event.threads.map((thread) => ({
        title: thread.title,
        likes: thread.likesCount,
        handle: thread.author.profile?.handle ?? "user",
      })),
      allowedEmailDomains: event.allowedEmailDomains,
      hasInviteCode: Boolean(event.inviteCodeHash),
    };
  } catch {
    const demoEvent = getEvent(slug);
    return demoEvent ? fromDemo(demoEvent) : null;
  }
}
