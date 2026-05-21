import crypto from "node:crypto";
import type { EventKind, EventTemplateKind, EventVisibility } from "@/lib/domain";

export type EventTemplateTrack = {
  slug: string;
  title: string;
  description: string;
  tags: string[];
};

export type EventTemplateStage = {
  slug: string;
  title: string;
  description: string;
  startOffsetHours: number;
  endOffsetHours: number;
  requiresSubmission: boolean;
};

export type EventTemplate = {
  kind: EventTemplateKind;
  eventKind: EventKind;
  title: string;
  tagline: string;
  description: string;
  theme: string;
  tags: string[];
  minTeamSize: number;
  maxTeamSize: number;
  criteria: { label: string; weight: number }[];
  tracks: EventTemplateTrack[];
  stages: EventTemplateStage[];
};

export type EventAccessPolicy = {
  visibility: EventVisibility;
  inviteCodeHash?: string | null;
  allowedEmailDomains: string[];
};

export type MaterializedStage = {
  slug: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  requiresSubmission: boolean;
  sortOrder: number;
};

type JudgeConflictInput = {
  judgeId: string;
  registrations: { userId: string; status: string }[];
  teams: {
    captainId?: string | null;
    members: { userId: string; status: string }[];
  }[];
};

const inactiveRegistrationStatuses = new Set(["REJECTED", "WITHDRAWN"]);
const inactiveMemberStatuses = new Set(["LEFT", "REMOVED"]);

export const eventTemplates: Record<EventTemplateKind, EventTemplate> = {
  GAME_JAM: {
    kind: "GAME_JAM",
    eventKind: "GAME_JAM",
    title: "Game Jam",
    tagline: "Короткий джем для игровых прототипов, арта, звука и браузерных демо.",
    description: "Команды собирают игровой прототип, публикуют билд и получают фидбек жюри.",
    theme: "Тема откроется на старте",
    tags: ["game", "html5", "prototype"],
    minTeamSize: 1,
    maxTeamSize: 5,
    criteria: [
      { label: "gameplay", weight: 35 },
      { label: "theme", weight: 25 },
      { label: "visual", weight: 20 },
      { label: "demo", weight: 20 },
    ],
    tracks: [
      { slug: "game", title: "Игра", description: "Core loop, правила и playable build.", tags: ["gameplay"] },
      { slug: "art", title: "Арт", description: "Визуальный стиль, UI, персонажи и сцены.", tags: ["art"] },
      { slug: "sound", title: "Звук", description: "Музыка, эффекты и аудио-настроение.", tags: ["audio"] },
    ],
    stages: [
      { slug: "pitch", title: "Питч", description: "Команда фиксирует идею и роли.", startOffsetHours: 0, endOffsetHours: 8, requiresSubmission: false },
      { slug: "prototype", title: "Прототип", description: "Первый playable loop и список рисков.", startOffsetHours: 8, endOffsetHours: 36, requiresSubmission: true },
      { slug: "final", title: "Финал", description: "Финальный билд, видео и страница проекта.", startOffsetHours: 36, endOffsetHours: 72, requiresSubmission: true },
    ],
  },
  HACKATHON: {
    kind: "HACKATHON",
    eventKind: "HACKATHON",
    title: "Hackathon",
    tagline: "Продуктовый хакатон с треками, менторингом и финальным демо.",
    description: "Участники решают задачу, подтверждают репозиторий и защищают MVP.",
    theme: "Продуктовый вызов",
    tags: ["hackathon", "mvp", "api"],
    minTeamSize: 2,
    maxTeamSize: 6,
    criteria: [
      { label: "impact", weight: 30 },
      { label: "tech", weight: 30 },
      { label: "ux", weight: 20 },
      { label: "pitch", weight: 20 },
    ],
    tracks: [
      { slug: "product", title: "Продукт", description: "Ценность, сценарии и метрики.", tags: ["product"] },
      { slug: "engineering", title: "Инженерия", description: "Backend, API, надежность и интеграции.", tags: ["backend"] },
      { slug: "demo", title: "Демо", description: "Презентация, запуск и понятный walkthrough.", tags: ["pitch"] },
    ],
    stages: [
      { slug: "pitch", title: "Питч", description: "Кейс, гипотеза и состав команды.", startOffsetHours: 0, endOffsetHours: 12, requiresSubmission: false },
      { slug: "prototype", title: "Прототип", description: "MVP и технический чекпоинт.", startOffsetHours: 12, endOffsetHours: 48, requiresSubmission: true },
      { slug: "final", title: "Финал", description: "Сабмит, демо и оценка жюри.", startOffsetHours: 48, endOffsetHours: 72, requiresSubmission: true },
    ],
  },
  CASE_CHAMPIONSHIP: {
    kind: "CASE_CHAMPIONSHIP",
    eventKind: "HACKATHON",
    title: "Case Championship",
    tagline: "Соревнование по корпоративным кейсам с треками от партнеров.",
    description: "Команды работают с кейсами компаний, готовят решение и публичную защиту.",
    theme: "Кейс от партнера",
    tags: ["case", "sponsor", "pitch"],
    minTeamSize: 2,
    maxTeamSize: 5,
    criteria: [
      { label: "case fit", weight: 35 },
      { label: "business", weight: 25 },
      { label: "prototype", weight: 25 },
      { label: "pitch", weight: 15 },
    ],
    tracks: [
      { slug: "sponsor-case", title: "Кейс", description: "Проблема компании и ограничения.", tags: ["case"] },
      { slug: "analytics", title: "Аналитика", description: "Данные, выводы и проверка гипотез.", tags: ["data"] },
      { slug: "presentation", title: "Защита", description: "Pitch deck, демо и ответы жюри.", tags: ["pitch"] },
    ],
    stages: [
      { slug: "pitch", title: "Питч", description: "Выбор кейса и первичная гипотеза.", startOffsetHours: 0, endOffsetHours: 10, requiresSubmission: false },
      { slug: "prototype", title: "Прототип", description: "Решение и экономический эффект.", startOffsetHours: 10, endOffsetHours: 42, requiresSubmission: true },
      { slug: "final", title: "Финал", description: "Защита перед партнером и жюри.", startOffsetHours: 42, endOffsetHours: 56, requiresSubmission: true },
    ],
  },
  DESIGN_SPRINT: {
    kind: "DESIGN_SPRINT",
    eventKind: "QUICK_JAM",
    title: "Design Sprint",
    tagline: "Быстрый спринт для исследования, прототипа и теста интерфейса.",
    description: "Команды проходят путь от проблемы до интерактивного прототипа.",
    theme: "Пользовательский сценарий",
    tags: ["design", "ux", "prototype"],
    minTeamSize: 1,
    maxTeamSize: 4,
    criteria: [
      { label: "research", weight: 25 },
      { label: "flow", weight: 30 },
      { label: "visual", weight: 20 },
      { label: "test", weight: 25 },
    ],
    tracks: [
      { slug: "research", title: "Research", description: "Проблема, аудитория и инсайты.", tags: ["research"] },
      { slug: "prototype", title: "Prototype", description: "Кликабельный прототип и UI states.", tags: ["figma"] },
      { slug: "validation", title: "Validation", description: "Тесты, выводы и следующий шаг.", tags: ["testing"] },
    ],
    stages: [
      { slug: "pitch", title: "Питч", description: "Проблема и критерий успеха.", startOffsetHours: 0, endOffsetHours: 6, requiresSubmission: false },
      { slug: "prototype", title: "Прототип", description: "Основной сценарий и дизайн-система.", startOffsetHours: 6, endOffsetHours: 30, requiresSubmission: true },
      { slug: "final", title: "Финал", description: "Демо прототипа и результаты теста.", startOffsetHours: 30, endOffsetHours: 48, requiresSubmission: true },
    ],
  },
};

export function getEventTemplate(kind: EventTemplateKind) {
  return eventTemplates[kind];
}

export function slugifyEventTitle(title: string) {
  return title
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function parseDomainList(input: string) {
  return Array.from(
    new Set(
      input
        .split(/[\s,;]+/)
        .map((domain) => domain.trim().toLowerCase().replace(/^@/, ""))
        .filter((domain) => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)),
    ),
  );
}

export function hashInviteCode(inviteCode: string, secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "dev-secret") {
  return crypto
    .createHash("sha256")
    .update(`${secret}:${inviteCode.trim().toLowerCase()}`)
    .digest("hex");
}

export function verifyInviteCode(inviteCode: string | null | undefined, inviteCodeHash: string | null | undefined) {
  if (!inviteCode || !inviteCodeHash) {
    return false;
  }

  return hashInviteCode(inviteCode) === inviteCodeHash;
}

export function isEmailAllowedForDomains(email: string | null | undefined, domains: string[]) {
  if (!email || domains.length === 0) {
    return false;
  }

  const domain = email.toLowerCase().split("@").at(1);
  return Boolean(domain && domains.some((allowedDomain) => domain === allowedDomain || domain.endsWith(`.${allowedDomain}`)));
}

export function validatePrivateEventAccess(policy: EventAccessPolicy, userEmail: string | null | undefined, inviteCode?: string | null) {
  if (policy.visibility === "PUBLIC") {
    return { allowed: true, reason: "public" as const };
  }

  if (verifyInviteCode(inviteCode, policy.inviteCodeHash)) {
    return { allowed: true, reason: "invite" as const };
  }

  if (isEmailAllowedForDomains(userEmail, policy.allowedEmailDomains)) {
    return { allowed: true, reason: "domain" as const };
  }

  return { allowed: false, reason: "private" as const };
}

export function materializeTemplateStages(template: EventTemplate, startsAt: Date, endsAt: Date) {
  const eventStart = startsAt.getTime();
  const eventEnd = endsAt.getTime();

  return template.stages.map<MaterializedStage>((stage, index) => {
    const stageStart = new Date(Math.min(eventStart + stage.startOffsetHours * 60 * 60 * 1000, eventEnd));
    const stageEnd = new Date(Math.min(eventStart + stage.endOffsetHours * 60 * 60 * 1000, eventEnd));

    return {
      slug: stage.slug,
      title: stage.title,
      description: stage.description,
      startsAt: stageStart,
      endsAt: stageEnd,
      requiresSubmission: stage.requiresSubmission,
      sortOrder: index,
    };
  });
}

export function validateStageOrder(stages: { startsAt: Date; endsAt: Date }[]) {
  let previousEnd: Date | null = null;

  for (const stage of stages) {
    if (stage.startsAt >= stage.endsAt) {
      return { ok: false, message: "Дата начала этапа должна быть раньше дедлайна." };
    }

    if (previousEnd && stage.startsAt < previousEnd) {
      return { ok: false, message: "Этапы не должны пересекаться." };
    }

    previousEnd = stage.endsAt;
  }

  return { ok: true, message: "" };
}

export function detectJudgeConflicts(input: JudgeConflictInput) {
  const reasons: string[] = [];

  if (input.registrations.some((registration) => registration.userId === input.judgeId && !inactiveRegistrationStatuses.has(registration.status))) {
    reasons.push("Судья уже зарегистрирован участником этого события.");
  }

  if (input.teams.some((team) => team.captainId === input.judgeId)) {
    reasons.push("Судья является капитаном команды этого события.");
  }

  if (
    input.teams.some((team) =>
      team.members.some((member) => member.userId === input.judgeId && !inactiveMemberStatuses.has(member.status)),
    )
  ) {
    reasons.push("Судья входит в команду этого события.");
  }

  return {
    hasConflict: reasons.length > 0,
    reasons,
  };
}
