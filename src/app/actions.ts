"use server";

import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { z } from "zod";
import {
  buildMagicLoginUrl,
  createRawMagicToken,
  formatZodErrors,
  getMagicTokenExpiry,
  hashMagicToken,
  magicRequestSchema,
  registerUserSchema,
} from "@/lib/auth-flow";
import { authOptions } from "@/lib/auth";
import { getRegistrationStatusForFee } from "@/lib/payments";
import { assertActionRole } from "@/lib/rbac";
import { parseGitRepoUrl } from "@/lib/repositories";
import { prisma } from "@/lib/prisma";
import { encryptGitTokens, fetchGitIdentity, verifyRepoWithOAuth } from "@/lib/git-oauth";
import { eventTemplateKinds, eventVisibilities } from "@/lib/domain";
import {
  detectJudgeConflicts,
  getEventTemplate,
  hashInviteCode,
  materializeTemplateStages,
  parseDomainList,
  slugifyEventTitle,
  validatePrivateEventAccess as validatePrivateEventAccessPolicy,
  validateStageOrder,
} from "@/lib/event-organization";

const eventRegistrationSchema = z.object({
  eventSlug: z.string().min(3),
  entryFeeKopecks: z.coerce.number().int().min(0).default(0),
  inviteCode: z.string().optional(),
});

const teamSchema = z.object({
  eventSlug: z.string().min(3),
  name: z.string().min(2).max(80),
  neededRoles: z.string().default(""),
});

const projectSchema = z.object({
  eventSlug: z.string().min(3),
  title: z.string().min(2).max(100),
  tagline: z.string().trim().max(180).optional(),
  track: z.string().trim().max(80).optional(),
  teamId: z.string().optional(),
  repoUrl: z.string().url(),
});

const profileUpdateSchema = z.object({
  handle: registerUserSchema.shape.handle,
  name: z.string().trim().min(2, "Имя слишком короткое.").max(80, "Имя слишком длинное."),
  headline: z.string().trim().min(2, "Headline слишком короткий.").max(120, "Headline слишком длинный."),
  bio: z.string().trim().max(900, "Bio слишком длинное.").default(""),
  city: z.string().trim().max(80).optional(),
  skills: z.string().default(""),
  availability: z.string().trim().max(120).default("open"),
  github: z.string().trim().url().optional().or(z.literal("")),
  gitlab: z.string().trim().url().optional().or(z.literal("")),
  linkedin: z.string().trim().url().optional().or(z.literal("")),
  website: z.string().trim().url().optional().or(z.literal("")),
});

const gitVerseTokenSchema = z.object({
  token: z.string().trim().min(20, "GitVerse token слишком короткий."),
});

const wallPostSchema = z.object({
  eventSlug: z.string().min(3),
  body: z.string().trim().min(2, "Пост слишком короткий.").max(1200, "Пост слишком длинный."),
});

const wallCommentSchema = z.object({
  threadId: z.string().min(3),
  body: z.string().trim().min(1, "Комментарий пустой.").max(500, "Комментарий слишком длинный."),
});

const threadSchema = z.object({
  threadId: z.string().min(3),
});

const dateField = z
  .string()
  .min(1)
  .transform((value, context) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      context.addIssue({ code: "custom", message: "Некорректная дата." });
      return z.NEVER;
    }

    return date;
  });

const eventTemplateSchema = z.object({
  templateKind: z.enum(eventTemplateKinds),
  title: z.string().trim().min(3, "Название слишком короткое.").max(100, "Название слишком длинное."),
  slug: z.string().trim().max(72).optional(),
  visibility: z.enum(eventVisibilities).default("PUBLIC"),
  inviteCode: z.string().trim().optional(),
  allowedEmailDomains: z.string().default(""),
  startsAt: dateField,
  endsAt: dateField,
  registrationClosesAt: dateField,
});

const eventAccessSchema = z.object({
  eventSlug: z.string().min(3),
  visibility: z.enum(eventVisibilities),
  inviteCode: z.string().trim().optional(),
  allowedEmailDomains: z.string().default(""),
});

const eventTrackSchema = z.object({
  eventSlug: z.string().min(3),
  trackId: z.string().optional(),
  title: z.string().trim().min(2, "Название трека слишком короткое.").max(80, "Название трека слишком длинное."),
  slug: z.string().trim().max(72).optional(),
  description: z.string().trim().min(2, "Описание трека слишком короткое.").max(280, "Описание трека слишком длинное."),
  tags: z.string().default(""),
  sortOrder: z.coerce.number().int().min(0).max(99).default(0),
});

const eventStageSchema = z.object({
  eventSlug: z.string().min(3),
  stageId: z.string().optional(),
  title: z.string().trim().min(2, "Название этапа слишком короткое.").max(80, "Название этапа слишком длинное."),
  slug: z.string().trim().max(72).optional(),
  description: z.string().trim().min(2, "Описание этапа слишком короткое.").max(280, "Описание этапа слишком длинное."),
  startsAt: dateField,
  endsAt: dateField,
  requiresSubmission: z.string().optional(),
  visibleToParticipants: z.string().optional(),
  sortOrder: z.coerce.number().int().min(0).max(99).default(0),
});

const judgeAssignmentSchema = z.object({
  eventSlug: z.string().min(3),
  judgeId: z.string().min(3),
  trackId: z.string().optional(),
  note: z.string().trim().max(240).optional(),
});

type ActionState<T = unknown> = {
  ok: boolean;
  message: string;
  data?: T;
};

function parseActionString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value : "";
}

function parseCsvList(input: string) {
  return input
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

async function ensureUniqueEventSlug(input: string) {
  const baseSlug = slugifyEventTitle(input) || `event-${nanoid(6).toLowerCase()}`;
  let slug = baseSlug;
  let suffix = 2;

  while (await prisma.event.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return slug;
}

async function ensureUniqueProjectSlug(eventId: string, input: string) {
  const baseSlug = slugifyEventTitle(input) || `project-${nanoid(6).toLowerCase()}`;
  let slug = baseSlug;
  let suffix = 2;

  while (await prisma.project.findUnique({ where: { eventId_slug: { eventId, slug } }, select: { id: true } })) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return slug;
}

async function getManageableEvent(eventSlug: string, userId: string, role?: string | null) {
  const event = await prisma.event.findUnique({
    where: { slug: eventSlug },
    select: { id: true, slug: true, organizerId: true, inviteCodeHash: true },
  });

  if (!event) {
    return { ok: false as const, message: "Событие не найдено." };
  }

  if (role !== "ADMIN" && event.organizerId && event.organizerId !== userId) {
    return { ok: false as const, message: "Это событие может менять только организатор." };
  }

  return { ok: true as const, event };
}

export async function registerUser(_state: unknown, formData: FormData): Promise<ActionState<{ email: string }>> {
  const parsed = registerUserSchema.safeParse({
    name: formData.get("name"),
    handle: formData.get("handle"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { email: parsed.data.email },
        { profile: { handle: parsed.data.handle } },
      ],
    },
    select: {
      email: true,
      profile: { select: { handle: true } },
    },
  });

  if (existing?.email === parsed.data.email) {
    return { ok: false, message: "Такой email уже зарегистрирован." };
  }

  if (existing?.profile?.handle === parsed.data.handle) {
    return { ok: false, message: "Такой handle уже занят." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: "PARTICIPANT",
      profile: {
        create: {
          handle: parsed.data.handle,
          headline: "Участник HackJam",
          bio: "",
          skills: [],
          badges: [],
        },
      },
    },
  });

  return {
    ok: true,
    message: "Аккаунт создан.",
    data: { email: parsed.data.email },
  };
}

export async function requestMagicLink(_state: unknown, formData: FormData): Promise<ActionState<{ magicUrl: string }>> {
  const parsed = magicRequestSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });

  if (!user) {
    return { ok: false, message: "Пользователь с таким email не найден." };
  }

  const rawToken = createRawMagicToken();
  const tokenHash = hashMagicToken(rawToken);
  const identifier = `magic:${parsed.data.email}`;

  await prisma.verificationToken.deleteMany({ where: { identifier } });
  await prisma.verificationToken.create({
    data: {
      identifier,
      token: tokenHash,
      expires: getMagicTokenExpiry(),
    },
  });

  return {
    ok: true,
    message: "Dev magic-link готов.",
    data: { magicUrl: buildMagicLoginUrl(rawToken) },
  };
}

export async function updateProfile(_state: unknown, formData: FormData): Promise<ActionState<{ handle: string }>> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN", "JURY", "SPONSOR"]);

  const parsed = profileUpdateSchema.safeParse({
    handle: formData.get("handle"),
    name: formData.get("name"),
    headline: formData.get("headline"),
    bio: formData.get("bio") ?? "",
    city: formData.get("city") ?? "",
    skills: formData.get("skills") ?? "",
    availability: formData.get("availability") ?? "open",
    github: formData.get("github") ?? "",
    gitlab: formData.get("gitlab") ?? "",
    linkedin: formData.get("linkedin") ?? "",
    website: formData.get("website") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const currentProfile = await prisma.profile.findUnique({
    where: { userId: session?.user?.id ?? "" },
    select: { handle: true },
  });

  const sameHandle = currentProfile?.handle === parsed.data.handle;
  if (!sameHandle) {
    const existing = await prisma.profile.findUnique({
      where: { handle: parsed.data.handle },
      select: { userId: true },
    });

    if (existing && existing.userId !== session?.user?.id) {
      return { ok: false, message: "Такой handle уже занят." };
    }
  }

  const links = Object.fromEntries(
    [
      ["github", parsed.data.github],
      ["gitlab", parsed.data.gitlab],
      ["linkedin", parsed.data.linkedin],
      ["website", parsed.data.website],
    ].filter(([, value]) => Boolean(value)),
  );

  await prisma.user.update({
    where: { id: session?.user?.id ?? "" },
    data: {
      name: parsed.data.name,
      profile: {
        upsert: {
          create: {
            handle: parsed.data.handle,
            headline: parsed.data.headline,
            bio: parsed.data.bio,
            city: parsed.data.city || null,
            skills: parseCsvList(parsed.data.skills),
            availability: parsed.data.availability,
            links,
            badges: [],
          },
          update: {
            handle: parsed.data.handle,
            headline: parsed.data.headline,
            bio: parsed.data.bio,
            city: parsed.data.city || null,
            skills: parseCsvList(parsed.data.skills),
            availability: parsed.data.availability,
            links,
          },
        },
      },
    },
  });

  if (currentProfile?.handle) {
    revalidatePath(`/profile/${currentProfile.handle}`);
  }
  revalidatePath(`/profile/${parsed.data.handle}`);

  return { ok: true, message: "Профиль обновлен.", data: { handle: parsed.data.handle } };
}

export async function connectGitVerseToken(_state: unknown, formData: FormData): Promise<ActionState<{ login: string }>> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { ok: false, message: "Сначала войди в аккаунт HackJam." };
  }

  const parsed = gitVerseTokenSchema.safeParse({
    token: formData.get("token"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  try {
    const identity = await fetchGitIdentity("gitverse", parsed.data.token);
    const encrypted = encryptGitTokens({ accessToken: parsed.data.token });

    await prisma.integrationAccount.upsert({
      where: {
        provider_externalId: {
          provider: "gitverse",
          externalId: identity.externalId,
        },
      },
      create: {
        userId: session.user.id,
        kind: "GIT",
        provider: "gitverse",
        externalId: identity.externalId,
        accessTokenEncrypted: encrypted.accessTokenEncrypted,
        refreshTokenEncrypted: null,
        metadata: {
          login: identity.login,
          source: "personal_token",
          tokenType: "bearer",
          connectedAt: new Date().toISOString(),
        },
      },
      update: {
        userId: session.user.id,
        accessTokenEncrypted: encrypted.accessTokenEncrypted,
        refreshTokenEncrypted: null,
        metadata: {
          login: identity.login,
          source: "personal_token",
          tokenType: "bearer",
          connectedAt: new Date().toISOString(),
        },
      },
    });

    revalidatePath("/auth");
    revalidatePath("/integrations/git/gitverse/setup");

    return {
      ok: true,
      message: `GitVerse подключен: @${identity.login}.`,
      data: { login: identity.login },
    };
  } catch (error) {
    console.error(error);
    return { ok: false, message: "GitVerse не принял токен. Проверь доступ к Public API/репозиториям." };
  }
}

export async function createEventFromTemplate(_state: unknown, formData: FormData): Promise<ActionState<{ slug: string }>> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["ORGANIZER", "ADMIN"]);

  const parsed = eventTemplateSchema.safeParse({
    templateKind: formData.get("templateKind"),
    title: formData.get("title"),
    slug: formData.get("slug"),
    visibility: formData.get("visibility") ?? "PUBLIC",
    inviteCode: formData.get("inviteCode"),
    allowedEmailDomains: formData.get("allowedEmailDomains") ?? "",
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    registrationClosesAt: formData.get("registrationClosesAt"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const input = parsed.data;
  if (input.startsAt >= input.endsAt) {
    return { ok: false, message: "Дата старта должна быть раньше финала." };
  }

  if (input.registrationClosesAt > input.endsAt) {
    return { ok: false, message: "Регистрация должна закрываться до финала события." };
  }

  const allowedEmailDomains = parseDomainList(input.allowedEmailDomains);
  const inviteCode = input.inviteCode?.trim();

  if (input.visibility === "PRIVATE" && !inviteCode && allowedEmailDomains.length === 0) {
    return { ok: false, message: "Для приватного события нужен инвайт-код или домен почты." };
  }

  const template = getEventTemplate(input.templateKind);
  const slug = await ensureUniqueEventSlug(input.slug || input.title);
  const stages = materializeTemplateStages(template, input.startsAt, input.endsAt);
  const stageOrder = validateStageOrder(stages);

  if (!stageOrder.ok) {
    return { ok: false, message: stageOrder.message };
  }

  const event = await prisma.event.create({
    data: {
      slug,
      title: input.title,
      kind: template.eventKind,
      status: "REGISTRATION_OPEN",
      visibility: input.visibility,
      templateKind: template.kind,
      tagline: template.tagline,
      description: template.description,
      theme: template.theme,
      tags: template.tags,
      generatedThemes: [],
      inviteCodeHash: inviteCode ? hashInviteCode(inviteCode) : null,
      allowedEmailDomains,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      registrationClosesAt: input.registrationClosesAt,
      publishedAt: new Date(),
      minTeamSize: template.minTeamSize,
      maxTeamSize: template.maxTeamSize,
      criteria: template.criteria,
      deadlines: stages.map((stage) => ({
        label: stage.title,
        date: stage.endsAt.toISOString(),
      })),
      organizerId: session?.user?.id,
      tracks: {
        create: template.tracks.map((track, index) => ({
          slug: track.slug,
          title: track.title,
          description: track.description,
          tags: track.tags,
          sortOrder: index,
        })),
      },
      stages: {
        create: stages.map((stage) => ({
          slug: stage.slug,
          title: stage.title,
          description: stage.description,
          startsAt: stage.startsAt,
          endsAt: stage.endsAt,
          sortOrder: stage.sortOrder,
          requiresSubmission: stage.requiresSubmission,
          visibleToParticipants: true,
        })),
      },
    },
  });

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/events/${event.slug}`);

  return { ok: true, message: "Событие создано.", data: { slug: event.slug } };
}

export async function updateEventAccess(_state: unknown, formData: FormData): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["ORGANIZER", "ADMIN"]);

  const parsed = eventAccessSchema.safeParse({
    eventSlug: formData.get("eventSlug"),
    visibility: formData.get("visibility"),
    inviteCode: formData.get("inviteCode"),
    allowedEmailDomains: formData.get("allowedEmailDomains") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const manageable = await getManageableEvent(parsed.data.eventSlug, session?.user?.id ?? "", session?.user?.role);
  if (!manageable.ok) {
    return { ok: false, message: manageable.message };
  }

  const domains = parseDomainList(parsed.data.allowedEmailDomains);
  const inviteCode = parsed.data.inviteCode?.trim();
  const nextInviteCodeHash = inviteCode ? hashInviteCode(inviteCode) : manageable.event.inviteCodeHash;

  if (parsed.data.visibility === "PRIVATE" && !nextInviteCodeHash && domains.length === 0) {
    return { ok: false, message: "Для приватного события нужен инвайт-код или домен почты." };
  }

  await prisma.event.update({
    where: { id: manageable.event.id },
    data: {
      visibility: parsed.data.visibility,
      inviteCodeHash: nextInviteCodeHash,
      allowedEmailDomains: domains,
    },
  });

  revalidatePath("/admin");
  revalidatePath(`/admin/events/${manageable.event.slug}`);
  revalidatePath(`/events/${manageable.event.slug}`);

  return { ok: true, message: "Доступ обновлен." };
}

export async function upsertEventTrack(_state: unknown, formData: FormData): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["ORGANIZER", "ADMIN"]);

  const parsed = eventTrackSchema.safeParse({
    eventSlug: formData.get("eventSlug"),
    trackId: formData.get("trackId"),
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    tags: formData.get("tags") ?? "",
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const manageable = await getManageableEvent(parsed.data.eventSlug, session?.user?.id ?? "", session?.user?.role);
  if (!manageable.ok) {
    return { ok: false, message: manageable.message };
  }

  const slug = slugifyEventTitle(parsed.data.slug || parsed.data.title) || `track-${nanoid(4).toLowerCase()}`;
  const data = {
    slug,
    title: parsed.data.title,
    description: parsed.data.description,
    tags: parseCsvList(parsed.data.tags),
    sortOrder: parsed.data.sortOrder,
  };

  if (parsed.data.trackId) {
    const result = await prisma.eventTrack.updateMany({
      where: { id: parsed.data.trackId, eventId: manageable.event.id },
      data,
    });

    if (result.count === 0) {
      return { ok: false, message: "Трек не найден в этом событии." };
    }
  } else {
    await prisma.eventTrack.create({
      data: {
        ...data,
        eventId: manageable.event.id,
      },
    });
  }

  revalidatePath(`/admin/events/${manageable.event.slug}`);
  revalidatePath(`/events/${manageable.event.slug}`);

  return { ok: true, message: "Трек сохранен." };
}

export async function upsertEventStage(_state: unknown, formData: FormData): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["ORGANIZER", "ADMIN"]);

  const parsed = eventStageSchema.safeParse({
    eventSlug: formData.get("eventSlug"),
    stageId: formData.get("stageId"),
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    requiresSubmission: formData.get("requiresSubmission"),
    visibleToParticipants: formData.get("visibleToParticipants"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  if (parsed.data.startsAt >= parsed.data.endsAt) {
    return { ok: false, message: "Дата начала этапа должна быть раньше дедлайна." };
  }

  const manageable = await getManageableEvent(parsed.data.eventSlug, session?.user?.id ?? "", session?.user?.role);
  if (!manageable.ok) {
    return { ok: false, message: manageable.message };
  }

  const slug = slugifyEventTitle(parsed.data.slug || parsed.data.title) || `stage-${nanoid(4).toLowerCase()}`;
  const data = {
    slug,
    title: parsed.data.title,
    description: parsed.data.description,
    startsAt: parsed.data.startsAt,
    endsAt: parsed.data.endsAt,
    requiresSubmission: parsed.data.requiresSubmission === "on",
    visibleToParticipants: parsed.data.visibleToParticipants !== "off",
    sortOrder: parsed.data.sortOrder,
  };

  const currentStages = await prisma.eventStage.findMany({
    where: { eventId: manageable.event.id },
    orderBy: [{ sortOrder: "asc" }, { startsAt: "asc" }],
    select: { id: true, startsAt: true, endsAt: true, title: true, sortOrder: true },
  });
  const proposedStages = [
    ...currentStages
      .filter((stage) => stage.id !== parsed.data.stageId)
      .map((stage) => ({
        startsAt: stage.startsAt,
        endsAt: stage.endsAt,
        title: stage.title,
        sortOrder: stage.sortOrder,
      })),
    {
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      title: data.title,
      sortOrder: data.sortOrder,
    },
  ].sort((left, right) => left.sortOrder - right.sortOrder || left.startsAt.getTime() - right.startsAt.getTime());
  const order = validateStageOrder(proposedStages);

  if (!order.ok) {
    return { ok: false, message: order.message };
  }

  if (parsed.data.stageId) {
    const result = await prisma.eventStage.updateMany({
      where: { id: parsed.data.stageId, eventId: manageable.event.id },
      data,
    });

    if (result.count === 0) {
      return { ok: false, message: "Этап не найден в этом событии." };
    }
  } else {
    await prisma.eventStage.create({
      data: {
        ...data,
        eventId: manageable.event.id,
      },
    });
  }

  await prisma.event.update({
    where: { id: manageable.event.id },
    data: {
      deadlines: proposedStages.map((stage) => ({ label: stage.title, date: stage.endsAt.toISOString() })),
    },
  });

  revalidatePath(`/admin/events/${manageable.event.slug}`);
  revalidatePath(`/events/${manageable.event.slug}`);

  return { ok: true, message: "Этап сохранен." };
}

export async function checkJudgeConflicts(_state: unknown, formData: FormData): Promise<ActionState<{ hasConflict: boolean; reasons: string[] }>> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["ORGANIZER", "ADMIN"]);

  const parsed = judgeAssignmentSchema.safeParse({
    eventSlug: formData.get("eventSlug"),
    judgeId: formData.get("judgeId"),
    trackId: formData.get("trackId"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const manageable = await getManageableEvent(parsed.data.eventSlug, session?.user?.id ?? "", session?.user?.role);
  if (!manageable.ok) {
    return { ok: false, message: manageable.message };
  }

  const event = await prisma.event.findUnique({
    where: { id: manageable.event.id },
    include: {
      registrations: { select: { userId: true, status: true } },
      teams: {
        select: {
          captainId: true,
          members: { select: { userId: true, status: true } },
        },
      },
    },
  });

  if (!event) {
    return { ok: false, message: "Событие не найдено." };
  }

  const result = detectJudgeConflicts({
    judgeId: parsed.data.judgeId,
    registrations: event.registrations,
    teams: event.teams,
  });

  return {
    ok: !result.hasConflict,
    message: result.hasConflict ? result.reasons.join(" ") : "Конфликтов не найдено.",
    data: result,
  };
}

export async function assignEventJudge(_state: unknown, formData: FormData): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["ORGANIZER", "ADMIN"]);

  const parsed = judgeAssignmentSchema.safeParse({
    eventSlug: formData.get("eventSlug"),
    judgeId: formData.get("judgeId"),
    trackId: formData.get("trackId"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const manageable = await getManageableEvent(parsed.data.eventSlug, session?.user?.id ?? "", session?.user?.role);
  if (!manageable.ok) {
    return { ok: false, message: manageable.message };
  }

  const judge = await prisma.user.findUnique({
    where: { id: parsed.data.judgeId },
    select: { id: true, role: true },
  });

  if (!judge || !["JURY", "ORGANIZER", "ADMIN"].includes(judge.role)) {
    return { ok: false, message: "Выбери пользователя с ролью жюри или организатора." };
  }

  const conflictCheck = await checkJudgeConflicts(null, formData);
  if (!conflictCheck.ok) {
    return { ok: false, message: conflictCheck.message };
  }

  await prisma.eventJudgeAssignment.upsert({
    where: {
      eventId_judgeId: {
        eventId: manageable.event.id,
        judgeId: parsed.data.judgeId,
      },
    },
    create: {
      eventId: manageable.event.id,
      judgeId: parsed.data.judgeId,
      trackId: parsed.data.trackId || null,
      note: parsed.data.note,
      conflictSnapshot: conflictCheck.data ?? {},
    },
    update: {
      trackId: parsed.data.trackId || null,
      note: parsed.data.note,
      status: "ACTIVE",
      conflictSnapshot: conflictCheck.data ?? {},
    },
  });

  revalidatePath(`/admin/events/${manageable.event.slug}`);
  revalidatePath(`/events/${manageable.event.slug}`);

  return { ok: true, message: "Судья назначен." };
}

export async function validatePrivateEventAccess(_state: unknown, formData: FormData): Promise<ActionState<{ allowed: boolean; reason: string }>> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN", "JURY", "SPONSOR"]);

  const eventSlug = parseActionString(formData.get("eventSlug"));
  const inviteCode = parseActionString(formData.get("inviteCode"));

  const event = await prisma.event.findUnique({
    where: { slug: eventSlug },
    select: {
      visibility: true,
      inviteCodeHash: true,
      allowedEmailDomains: true,
    },
  });

  if (!event) {
    return { ok: false, message: "Событие не найдено.", data: { allowed: false, reason: "missing" } };
  }

  const access = validatePrivateEventAccessPolicy(event, session?.user?.email, inviteCode);
  return {
    ok: access.allowed,
    message: access.allowed ? "Доступ подтвержден." : "Нужен инвайт-код или разрешенный домен почты.",
    data: access,
  };
}

export async function registerForEvent(_state: unknown, formData: FormData) {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN"]);

  const input = eventRegistrationSchema.parse({
    eventSlug: formData.get("eventSlug"),
    entryFeeKopecks: formData.get("entryFeeKopecks") ?? 0,
    inviteCode: formData.get("inviteCode") ?? "",
  });

  const event = await prisma.event.findUnique({
    where: { slug: input.eventSlug },
    select: {
      id: true,
      slug: true,
      visibility: true,
      inviteCodeHash: true,
      allowedEmailDomains: true,
    },
  });

  if (!event) {
    return { eventSlug: input.eventSlug, status: "REJECTED", error: "Событие не найдено." };
  }

  const access = validatePrivateEventAccessPolicy(event, session?.user?.email, input.inviteCode);
  if (!access.allowed) {
    return { eventSlug: input.eventSlug, status: "BLOCKED", error: "Нужен инвайт-код или разрешенный домен почты." };
  }

  const status = getRegistrationStatusForFee(input.entryFeeKopecks);
  await prisma.registration.upsert({
    where: {
      eventId_userId: {
        eventId: event.id,
        userId: session?.user?.id ?? "",
      },
    },
    create: {
      eventId: event.id,
      userId: session?.user?.id ?? "",
      status,
    },
    update: {
      status,
    },
  });

  revalidatePath(`/events/${event.slug}`);

  return {
    eventSlug: input.eventSlug,
    status,
  };
}

export async function createTeam(_state: unknown, formData: FormData) {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN"]);

  const input = teamSchema.parse({
    eventSlug: formData.get("eventSlug"),
    name: formData.get("name"),
    neededRoles: formData.get("neededRoles") ?? "",
  });

  return {
    ...input,
    neededRoles: input.neededRoles
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    status: "CREATED",
  };
}

export async function submitProject(_state: unknown, formData: FormData): Promise<ActionState<{ projectSlug: string; verified: boolean; verifyMethod: string }>> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN"]);

  const parsed = projectSchema.safeParse({
    eventSlug: formData.get("eventSlug"),
    title: formData.get("title"),
    tagline: formData.get("tagline") ?? "",
    track: formData.get("track") ?? "",
    teamId: formData.get("teamId") ?? "",
    repoUrl: formData.get("repoUrl"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const input = parsed.data;
  const repo = parseGitRepoUrl(input.repoUrl);

  if (!repo) {
    return { ok: false, message: "Неподдерживаемая ссылка на репозиторий." };
  }

  const event = await prisma.event.findUnique({
    where: { slug: input.eventSlug },
    include: {
      registrations: {
        where: { userId: session?.user?.id ?? "" },
        select: { id: true, status: true },
      },
      teams: {
        where: input.teamId ? { id: input.teamId } : undefined,
        include: { members: { select: { userId: true, status: true } } },
      },
      tracks: { select: { title: true, slug: true } },
    },
  });

  if (!event) {
    return { ok: false, message: "Событие не найдено." };
  }

  const isManager = session?.user?.role === "ADMIN" || session?.user?.role === "ORGANIZER";
  const isRegistered = event.registrations.some((registration) => registration.status !== "REJECTED" && registration.status !== "WITHDRAWN");
  const domainAccess = validatePrivateEventAccessPolicy(event, session?.user?.email).allowed;

  if (event.visibility === "PRIVATE" && !isManager && !isRegistered && !domainAccess) {
    return { ok: false, message: "Для отправки проекта нужен доступ к приватному событию." };
  }

  const selectedTeam = input.teamId ? event.teams[0] : null;
  if (input.teamId && !selectedTeam) {
    return { ok: false, message: "Команда не найдена в этом событии." };
  }

  if (selectedTeam) {
    const isCaptain = selectedTeam.captainId === session?.user?.id;
    const isMember = selectedTeam.members.some((member) => member.userId === session?.user?.id && member.status === "ACTIVE");
    if (!isCaptain && !isMember && !isManager) {
      return { ok: false, message: "Отправлять проект может капитан или участник команды." };
    }
  }

  const track = input.track?.trim();
  if (track && !event.tracks.some((eventTrack) => eventTrack.slug === track || eventTrack.title === track)) {
    return { ok: false, message: "Такого трека нет в событии." };
  }

  const integration = await prisma.integrationAccount.findFirst({
    where: {
      userId: session?.user?.id,
      provider: repo.provider,
      kind: "GIT",
    },
  });

  const verification = integration
    ? await verifyRepoWithOAuth(repo, integration.accessTokenEncrypted)
    : { verified: false, method: ".hackjam/verify.json", error: null };

  const projectSlug = await ensureUniqueProjectSlug(event.id, input.title);
  const tagline = input.tagline?.trim() || "Проект ожидает описания команды.";

  const project = await prisma.project.create({
    data: {
      eventId: event.id,
      teamId: selectedTeam?.id ?? null,
      ownerId: session?.user?.id ?? "",
      slug: projectSlug,
      title: input.title,
      tagline,
      description: tagline,
      track: track || null,
      repoUrl: repo.normalizedUrl,
      submittedAt: new Date(),
      submissions: {
        create: {
          version: 1,
          status: verification.verified ? "SUBMITTED" : "UNDER_REVIEW",
          notes: verification.verified ? "Repo verified by OAuth." : "Repo saved with fallback verification.",
          submittedById: session?.user?.id,
          submittedAt: new Date(),
          repoLinks: {
            create: {
              provider: repo.provider,
              url: repo.normalizedUrl,
              verified: verification.verified,
              verifyMethod: verification.method,
              lastCheckedAt: new Date(),
            },
          },
        },
      },
    },
  });

  revalidatePath(`/events/${event.slug}`);
  revalidatePath(`/projects/${project.slug}`);
  if (session?.user?.handle) {
    revalidatePath(`/profile/${session.user.handle}`);
  }

  return {
    ok: true,
    message: verification.verified ? "Проект отправлен, репозиторий подтвержден." : "Проект отправлен, репозиторий ждет проверки.",
    data: {
      projectSlug: project.slug,
      verified: verification.verified,
      verifyMethod: verification.method,
    },
  };
}

export async function createWallPost(_state: unknown, formData: FormData): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN", "JURY", "SPONSOR"]);

  const parsed = wallPostSchema.safeParse({
    eventSlug: formData.get("eventSlug"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const event = await prisma.event.findUnique({
    where: { slug: parsed.data.eventSlug },
    select: { id: true, slug: true },
  });

  if (!event) {
    return { ok: false, message: "Событие пока не найдено в базе. Запусти seed или создай мероприятие." };
  }

  await prisma.forumThread.create({
    data: {
      eventId: event.id,
      authorId: session?.user?.id ?? "",
      title: parsed.data.body.slice(0, 72),
      body: parsed.data.body,
    },
  });

  revalidatePath(`/events/${event.slug}/wall`);
  revalidatePath(`/events/${event.slug}`);
  return { ok: true, message: "Пост опубликован." };
}

export async function createWallComment(_state: unknown, formData: FormData): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN", "JURY", "SPONSOR"]);

  const parsed = wallCommentSchema.safeParse({
    threadId: formData.get("threadId"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const thread = await prisma.forumThread.findUnique({
    where: { id: parsed.data.threadId },
    include: { event: { select: { slug: true } } },
  });

  if (!thread) {
    return { ok: false, message: "Пост не найден." };
  }

  await prisma.comment.create({
    data: {
      threadId: thread.id,
      authorId: session?.user?.id ?? "",
      body: parsed.data.body,
    },
  });

  if (thread.event?.slug) {
    revalidatePath(`/events/${thread.event.slug}/wall`);
  }
  return { ok: true, message: "Комментарий добавлен." };
}

export async function toggleWallLike(_state: unknown, formData: FormData): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN", "JURY", "SPONSOR"]);

  const parsed = threadSchema.safeParse({ threadId: formData.get("threadId") });
  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const thread = await prisma.forumThread.findUnique({
    where: { id: parsed.data.threadId },
    include: { event: { select: { slug: true } } },
  });

  if (!thread) {
    return { ok: false, message: "Пост не найден." };
  }

  const existing = await prisma.forumReaction.findUnique({
    where: {
      threadId_userId: {
        threadId: thread.id,
        userId: session?.user?.id ?? "",
      },
    },
  });

  await prisma.$transaction([
    existing
      ? prisma.forumReaction.delete({ where: { id: existing.id } })
      : prisma.forumReaction.create({
          data: {
            threadId: thread.id,
            userId: session?.user?.id ?? "",
          },
        }),
    prisma.forumThread.update({
      where: { id: thread.id },
      data: {
        likesCount: existing ? { decrement: 1 } : { increment: 1 },
      },
    }),
  ]);

  if (thread.event?.slug) {
    revalidatePath(`/events/${thread.event.slug}/wall`);
  }

  return { ok: true, message: existing ? "Лайк снят." : "Лайк поставлен." };
}

export async function pinWallPost(_state: unknown, formData: FormData): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  assertActionRole(session, ["ORGANIZER", "ADMIN"]);

  const parsed = threadSchema.safeParse({ threadId: formData.get("threadId") });
  if (!parsed.success) {
    return { ok: false, message: formatZodErrors(parsed.error) };
  }

  const thread = await prisma.forumThread.findUnique({
    where: { id: parsed.data.threadId },
    include: { event: { select: { slug: true } } },
  });

  if (!thread) {
    return { ok: false, message: "Пост не найден." };
  }

  await prisma.forumThread.update({
    where: { id: thread.id },
    data: { pinned: !thread.pinned },
  });

  if (thread.event?.slug) {
    revalidatePath(`/events/${thread.event.slug}/wall`);
    revalidatePath(`/events/${thread.event.slug}`);
  }

  return { ok: true, message: thread.pinned ? "Пост откреплен." : "Пост закреплен." };
}
