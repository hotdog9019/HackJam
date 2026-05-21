import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import {
  eventTemplates,
  hashInviteCode,
  materializeTemplateStages,
  type EventTemplate,
} from "../src/lib/event-organization";

const password = "HackJam123!";

async function upsertUser(input: {
  email: string;
  name: string;
  handle: string;
  role: "PARTICIPANT" | "JURY" | "ADMIN" | "ORGANIZER";
  headline: string;
}) {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email: input.email },
    create: {
      email: input.email,
      name: input.name,
      role: input.role,
      passwordHash,
    },
    update: {
      name: input.name,
      role: input.role,
      passwordHash,
    },
  });

  await prisma.profile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      handle: input.handle,
      headline: input.headline,
      bio: "",
      skills: [],
      badges: [],
    },
    update: {
      handle: input.handle,
      headline: input.headline,
    },
  });

  return user;
}

async function syncEventTemplate(eventId: string, template: EventTemplate, startsAt: Date, endsAt: Date) {
  const stages = materializeTemplateStages(template, startsAt, endsAt);

  await prisma.eventTrack.deleteMany({ where: { eventId } });
  await prisma.eventStage.deleteMany({ where: { eventId } });

  await prisma.eventTrack.createMany({
    data: template.tracks.map((track, index) => ({
      eventId,
      slug: track.slug,
      title: track.title,
      description: track.description,
      tags: track.tags,
      sortOrder: index,
    })),
  });

  await prisma.eventStage.createMany({
    data: stages.map((stage) => ({
      eventId,
      slug: stage.slug,
      title: stage.title,
      description: stage.description,
      startsAt: stage.startsAt,
      endsAt: stage.endsAt,
      sortOrder: stage.sortOrder,
      requiresSubmission: stage.requiresSubmission,
      visibleToParticipants: true,
    })),
  });

  await prisma.event.update({
    where: { id: eventId },
    data: {
      deadlines: stages.map((stage) => ({ label: stage.title, date: stage.endsAt.toISOString() })),
    },
  });
}

async function main() {
  const participant = await upsertUser({
    email: "participant@hackjam.dev",
    name: "Demo Participant",
    handle: "demo-participant",
    role: "PARTICIPANT",
    headline: "Участник быстрых джемов",
  });
  const jury = await upsertUser({
    email: "jury@hackjam.dev",
    name: "Demo Jury",
    handle: "demo-jury",
    role: "JURY",
    headline: "Жюри, runtime и gameplay",
  });
  const admin = await upsertUser({
    email: "admin@hackjam.dev",
    name: "Demo Admin",
    handle: "demo-admin",
    role: "ADMIN",
    headline: "Организатор HackJam",
  });

  const event = await prisma.event.upsert({
    where: { slug: "build-jam-72" },
    create: {
      slug: "build-jam-72",
      title: "Build Jam 72",
      kind: "QUICK_JAM",
      status: "RUNNING",
      visibility: "PUBLIC",
      templateKind: "GAME_JAM",
      tagline: "72 часа на игру, которая объясняет сложную систему без лекций.",
      description: "Быстрый джем про симуляторы доверия, команды и live demo.",
      theme: "Симуляторы доверия",
      tags: ["game", "72h", "runtime"],
      generatedThemes: [],
      startsAt: new Date("2026-05-20T10:00:00+03:00"),
      endsAt: new Date("2026-05-23T10:00:00+03:00"),
      registrationClosesAt: new Date("2026-05-20T09:00:00+03:00"),
      publishedAt: new Date("2026-05-19T12:00:00+03:00"),
      criteria: [
        { label: "idea", weight: 25 },
        { label: "gameplay", weight: 30 },
        { label: "tech", weight: 25 },
        { label: "demo", weight: 20 },
      ],
      deadlines: [
        { label: "Soft demo", date: "2026-05-22T18:00:00+03:00" },
        { label: "Финальная сдача", date: "2026-05-23T10:00:00+03:00" },
      ],
      organizerId: admin.id,
    },
    update: {
      status: "RUNNING",
      organizerId: admin.id,
      visibility: "PUBLIC",
      templateKind: "GAME_JAM",
      publishedAt: new Date("2026-05-19T12:00:00+03:00"),
    },
  });
  await syncEventTemplate(event.id, eventTemplates.GAME_JAM, event.startsAt, event.endsAt);

  const privateEvent = await prisma.event.upsert({
    where: { slug: "mirea-case-sprint" },
    create: {
      slug: "mirea-case-sprint",
      title: "MIREA Case Sprint",
      kind: "HACKATHON",
      status: "REGISTRATION_OPEN",
      visibility: "PRIVATE",
      templateKind: "CASE_CHAMPIONSHIP",
      tagline: "Закрытый кейс-чемпионат для команд с корпоративным доступом.",
      description: "Приватное событие проверяет invite-code, домены почты, треки и этапы.",
      theme: "Сервис кампуса как API",
      tags: ["case", "mirea", "private"],
      generatedThemes: [],
      inviteCodeHash: hashInviteCode("mirea-private"),
      allowedEmailDomains: ["mirea.ru", "hackjam.dev"],
      startsAt: new Date("2026-06-10T10:00:00+03:00"),
      endsAt: new Date("2026-06-12T18:00:00+03:00"),
      registrationClosesAt: new Date("2026-06-09T23:59:00+03:00"),
      publishedAt: new Date("2026-05-20T12:00:00+03:00"),
      minTeamSize: eventTemplates.CASE_CHAMPIONSHIP.minTeamSize,
      maxTeamSize: eventTemplates.CASE_CHAMPIONSHIP.maxTeamSize,
      criteria: eventTemplates.CASE_CHAMPIONSHIP.criteria,
      deadlines: [],
      organizerId: admin.id,
    },
    update: {
      status: "REGISTRATION_OPEN",
      visibility: "PRIVATE",
      templateKind: "CASE_CHAMPIONSHIP",
      inviteCodeHash: hashInviteCode("mirea-private"),
      allowedEmailDomains: ["mirea.ru", "hackjam.dev"],
      organizerId: admin.id,
    },
  });
  await syncEventTemplate(privateEvent.id, eventTemplates.CASE_CHAMPIONSHIP, privateEvent.startsAt, privateEvent.endsAt);

  const govtechEvent = await prisma.event.upsert({
    where: { slug: "govtech-hack" },
    create: {
      slug: "govtech-hack",
      title: "GovTech Hack",
      kind: "HACKATHON",
      status: "REGISTRATION_OPEN",
      visibility: "PUBLIC",
      templateKind: "HACKATHON",
      tagline: "Прототипы для прозрачных городских сервисов и быстрых обратных связей.",
      description: "Хакатон про городские API, сервис-деск, открытые данные и надежные MVP.",
      theme: "Город как API",
      tags: ["civic", "backend", "ml", "case"],
      generatedThemes: [],
      startsAt: new Date("2026-06-03T11:00:00+03:00"),
      endsAt: new Date("2026-06-05T20:00:00+03:00"),
      registrationClosesAt: new Date("2026-06-02T23:59:00+03:00"),
      publishedAt: new Date("2026-05-20T12:00:00+03:00"),
      minTeamSize: eventTemplates.HACKATHON.minTeamSize,
      maxTeamSize: eventTemplates.HACKATHON.maxTeamSize,
      sponsorFeeKopecks: 1_200_000_00,
      criteria: [
        { label: "impact", weight: 35 },
        { label: "reliability", weight: 25 },
        { label: "ux", weight: 20 },
        { label: "pitch", weight: 20 },
      ],
      deadlines: [],
      organizerId: admin.id,
    },
    update: {
      status: "REGISTRATION_OPEN",
      visibility: "PUBLIC",
      templateKind: "HACKATHON",
      organizerId: admin.id,
    },
  });
  await syncEventTemplate(govtechEvent.id, eventTemplates.HACKATHON, govtechEvent.startsAt, govtechEvent.endsAt);

  const arcadeEvent = await prisma.event.upsert({
    where: { slug: "cloud-arcade" },
    create: {
      slug: "cloud-arcade",
      title: "Cloud Arcade",
      kind: "GAME_JAM",
      status: "PUBLISHED",
      visibility: "PUBLIC",
      templateKind: "GAME_JAM",
      tagline: "Публикуй HTML5 или контейнерную игру, получай live preview и голос публики.",
      description: "Джем для браузерных и контейнерных игровых демо.",
      theme: "Игры из облака",
      tags: ["container", "html5", "unity", "godot"],
      generatedThemes: [],
      startsAt: new Date("2026-06-14T12:00:00+03:00"),
      endsAt: new Date("2026-06-16T12:00:00+03:00"),
      registrationClosesAt: new Date("2026-06-14T11:00:00+03:00"),
      publishedAt: new Date("2026-05-20T12:00:00+03:00"),
      minTeamSize: eventTemplates.GAME_JAM.minTeamSize,
      maxTeamSize: eventTemplates.GAME_JAM.maxTeamSize,
      sponsorFeeKopecks: 500_000_00,
      criteria: [
        { label: "fun", weight: 35 },
        { label: "finish", weight: 25 },
        { label: "style", weight: 20 },
        { label: "runtime", weight: 20 },
      ],
      deadlines: [],
      organizerId: admin.id,
    },
    update: {
      status: "PUBLISHED",
      visibility: "PUBLIC",
      templateKind: "GAME_JAM",
      organizerId: admin.id,
    },
  });
  await syncEventTemplate(arcadeEvent.id, eventTemplates.GAME_JAM, arcadeEvent.startsAt, arcadeEvent.endsAt);

  await prisma.eventJudgeAssignment.upsert({
    where: {
      eventId_judgeId: {
        eventId: event.id,
        judgeId: jury.id,
      },
    },
    create: {
      eventId: event.id,
      judgeId: jury.id,
      note: "gameplay / runtime",
    },
    update: {
      status: "ACTIVE",
      note: "gameplay / runtime",
    },
  });

  await prisma.forumThread.deleteMany({ where: { eventId: event.id } });
  const firstPost = await prisma.forumThread.create({
    data: {
      eventId: event.id,
      authorId: admin.id,
      title: "Старт стены Build Jam 72",
      body: "Пишите сюда обновления команд, ищите людей и задавайте вопросы по runtime. Закрепляю правила на время джема.",
      pinned: true,
      likesCount: 1,
      reactions: {
        create: {
          userId: participant.id,
        },
      },
    },
  });

  await prisma.comment.createMany({
    data: [
      { threadId: firstPost.id, authorId: participant.id, body: "Ищем человека на звук, можно писать в комментарии." },
      { threadId: firstPost.id, authorId: jury.id, body: "По runtime: один HTTP порт через PORT, без host mounts." },
    ],
  });

  await prisma.forumThread.create({
    data: {
      eventId: event.id,
      authorId: participant.id,
      title: "Нужен sound designer на финальный день",
      body: "Команда делает кооперативный симулятор доверия. Нужны короткие UI-звуки и один loop для tense-сцены.",
      likesCount: 0,
    },
  });

  console.log("Seed complete. Login: participant@hackjam.dev / HackJam123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
