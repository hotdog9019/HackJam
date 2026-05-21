import type { EventKind, SubmissionStatus, UserRole } from "@/lib/domain";

export type DemoEvent = {
  slug: string;
  title: string;
  kind: EventKind;
  status: string;
  tagline: string;
  theme: string;
  startsAt: string;
  endsAt: string;
  participants: number;
  teams: number;
  projects: number;
  prize: string;
  tags: string[];
  deadlines: { label: string; date: string }[];
  tracks: { title: string; label: string }[];
  rules: string[];
  schedule: { time: string; title: string }[];
  criteria: { label: string; weight: string }[];
  prizes: { place: string; reward: string }[];
};

export type DemoProject = {
  slug: string;
  eventSlug: string;
  title: string;
  team: string;
  tagline: string;
  status: SubmissionStatus;
  score: number;
  likes: number;
  stack: string[];
  repoUrl: string;
  demoUrl: string;
  runtime: "LIVE" | "BUILDING" | "READY" | "OFFLINE";
  tags: string[];
  teamMembers: string[];
  artifacts: { label: string; value: string }[];
  changelog: string[];
};

export type DemoPerson = {
  handle: string;
  name: string;
  role: UserRole;
  headline: string;
  reputation: number;
  skills: string[];
  links: { label: string; href: string }[];
  availability: string;
};

export type DemoWallThread = {
  title: string;
  body: string;
  author: string;
  handle: string;
  likes: number;
  comments: string[];
  tag: string;
};

export const platformStats = [
  { label: "активных событий", value: "12", accent: "cyan" },
  { label: "проектов в портфолио", value: "428", accent: "green" },
  { label: "команд ищут людей", value: "64", accent: "orange" },
  { label: "runtime демо live", value: "37", accent: "cyan" },
];

export const events: DemoEvent[] = [
  {
    slug: "build-jam-72",
    title: "Build Jam 72",
    kind: "QUICK_JAM",
    status: "RUNNING",
    tagline: "72 часа на игру, которая объясняет сложную систему без лекций.",
    theme: "Симуляторы доверия",
    startsAt: "2026-05-20T10:00:00+03:00",
    endsAt: "2026-05-23T10:00:00+03:00",
    participants: 312,
    teams: 74,
    projects: 41,
    prize: "350 000 ₽",
    tags: ["game", "ai", "education", "72h"],
    deadlines: [
      { label: "Регистрация", date: "2026-05-20T09:00:00+03:00" },
      { label: "Soft demo", date: "2026-05-22T18:00:00+03:00" },
      { label: "Финальная сдача", date: "2026-05-23T10:00:00+03:00" },
    ],
    tracks: [
      { title: "Core loop", label: "игровая механика за 72 часа" },
      { title: "Trust systems", label: "репутация, сделки, роли" },
      { title: "Live demo", label: "контейнер или WebGL preview" },
    ],
    rules: [
      "Команда до 5 человек.",
      "Архивы, видео и PDF - до 500 MiB на проект.",
      "Репозиторий должен пройти Git verify.",
      "Демо публикуется после проверки файлов.",
    ],
    schedule: [
      { time: "20 мая, 10:00", title: "kickoff и тема" },
      { time: "21 мая, 18:00", title: "mentor check" },
      { time: "22 мая, 18:00", title: "soft demo" },
      { time: "23 мая, 12:00", title: "jury review" },
    ],
    criteria: [
      { label: "idea", weight: "25%" },
      { label: "gameplay", weight: "30%" },
      { label: "tech", weight: "25%" },
      { label: "demo", weight: "20%" },
    ],
    prizes: [
      { place: "1 place", reward: "200 000 ₽" },
      { place: "2 place", reward: "100 000 ₽" },
      { place: "community", reward: "50 000 ₽" },
    ],
  },
  {
    slug: "govtech-hack",
    title: "GovTech Hack",
    kind: "HACKATHON",
    status: "REGISTRATION_OPEN",
    tagline: "Прототипы для прозрачных городских сервисов и быстрых обратных связей.",
    theme: "Город как API",
    startsAt: "2026-06-03T11:00:00+03:00",
    endsAt: "2026-06-05T20:00:00+03:00",
    participants: 520,
    teams: 101,
    projects: 18,
    prize: "1 200 000 ₽",
    tags: ["civic", "backend", "ml", "case"],
    deadlines: [
      { label: "Команды", date: "2026-06-02T23:59:00+03:00" },
      { label: "MVP", date: "2026-06-05T12:00:00+03:00" },
      { label: "Pitch", date: "2026-06-05T18:00:00+03:00" },
    ],
    tracks: [
      { title: "Open data", label: "карты, очереди, заявки" },
      { title: "Service desk", label: "операторы и SLA" },
      { title: "AI assist", label: "поиск и классификация" },
    ],
    rules: ["OAuth repo verify.", "Демо должно открываться по preview URL.", "Коммерческие данные заменяются sandbox-набором."],
    schedule: [
      { time: "3 июня, 11:00", title: "case briefing" },
      { time: "4 июня, 19:00", title: "tech review" },
      { time: "5 июня, 18:00", title: "pitch" },
    ],
    criteria: [
      { label: "impact", weight: "35%" },
      { label: "reliability", weight: "25%" },
      { label: "ux", weight: "20%" },
      { label: "pitch", weight: "20%" },
    ],
    prizes: [
      { place: "1 place", reward: "700 000 ₽" },
      { place: "2 place", reward: "300 000 ₽" },
      { place: "special", reward: "200 000 ₽" },
    ],
  },
  {
    slug: "cloud-arcade",
    title: "Cloud Arcade",
    kind: "GAME_JAM",
    status: "PUBLISHED",
    tagline: "Публикуй HTML5 или контейнерную игру, получай live preview и голоса.",
    theme: "Игры из облака",
    startsAt: "2026-06-14T12:00:00+03:00",
    endsAt: "2026-06-16T12:00:00+03:00",
    participants: 188,
    teams: 46,
    projects: 13,
    prize: "500 000 ₽",
    tags: ["container", "html5", "unity", "godot"],
    deadlines: [
      { label: "Тема", date: "2026-06-14T12:00:00+03:00" },
      { label: "Build freeze", date: "2026-06-16T09:00:00+03:00" },
      { label: "Голосование", date: "2026-06-16T13:00:00+03:00" },
    ],
    tracks: [
      { title: "HTML5", label: "легкий браузерный билд" },
      { title: "Container", label: "Dockerfile + PORT" },
      { title: "Audience", label: "голоса и лайки" },
    ],
    rules: ["Запуск без host mounts.", "Non-root runtime.", "Один публичный HTTP порт."],
    schedule: [
      { time: "14 июня, 12:00", title: "theme drop" },
      { time: "15 июня, 20:00", title: "playtest" },
      { time: "16 июня, 13:00", title: "public vote" },
    ],
    criteria: [
      { label: "fun", weight: "35%" },
      { label: "finish", weight: "25%" },
      { label: "style", weight: "20%" },
      { label: "runtime", weight: "20%" },
    ],
    prizes: [
      { place: "winner", reward: "300 000 ₽" },
      { place: "runtime", reward: "120 000 ₽" },
      { place: "people", reward: "80 000 ₽" },
    ],
  },
];

export const projects: DemoProject[] = [
  {
    slug: "trust-loop",
    eventSlug: "build-jam-72",
    title: "Trust Loop",
    team: "Pixel Bureau",
    tagline: "Кооперативная игра про проверку обещаний в распределенной команде.",
    status: "UNDER_REVIEW",
    score: 8.7,
    likes: 184,
    stack: ["Godot", "TypeScript", "PostgreSQL"],
    repoUrl: "https://github.com/pixel-bureau/trust-loop",
    demoUrl: "https://trust-loop.preview.hackjam.local",
    runtime: "LIVE",
    tags: ["co-op", "trust", "sim"],
    teamMembers: ["Алиса", "Илья", "Ника", "Роман"],
    artifacts: [
      { label: "repo", value: "verified" },
      { label: "build", value: "PORT=3000" },
      { label: "video", value: "mp4 demo" },
    ],
    changelog: ["v0.3: добавлен голос команды", "v0.2: баланс доверия", "v0.1: первый runtime"],
  },
  {
    slug: "ledger-run",
    eventSlug: "build-jam-72",
    title: "Ledger Run",
    team: "Cache Miss",
    tagline: "Аркада про аудит ресурсов, где каждое действие меняет репутацию команды.",
    status: "SUBMITTED",
    score: 7.8,
    likes: 133,
    stack: ["Phaser", "FastAPI", "Redis"],
    repoUrl: "https://github.com/cache-miss/ledger-run",
    demoUrl: "https://ledger-run.preview.hackjam.local",
    runtime: "BUILDING",
    tags: ["arcade", "audit", "fast"],
    teamMembers: ["Кирилл", "Майя", "Данил"],
    artifacts: [
      { label: "repo", value: "verified" },
      { label: "archive", value: "142 MiB" },
      { label: "build", value: "queued" },
    ],
    changelog: ["v0.2: добавлены штрафы", "v0.1: готов игровой цикл"],
  },
  {
    slug: "signal-town",
    eventSlug: "build-jam-72",
    title: "Signal Town",
    team: "North Stack",
    tagline: "Пиксельный менеджер города, где доверие граждан зависит от скорости сигналов.",
    status: "APPROVED",
    score: 8.9,
    likes: 207,
    stack: ["Unity", "Node.js", "WebSocket"],
    repoUrl: "https://gitlab.com/north-stack/signal-town",
    demoUrl: "https://signal-town.preview.hackjam.local",
    runtime: "LIVE",
    tags: ["city", "signals", "strategy"],
    teamMembers: ["Саша", "Тимур", "Лера", "Олег"],
    artifacts: [
      { label: "repo", value: "verified" },
      { label: "video", value: "mov demo" },
      { label: "runtime", value: "approved" },
    ],
    changelog: ["v1.0: открыто демо", "v0.8: добавлены районы", "v0.5: UI для операторов"],
  },
  {
    slug: "quiet-market",
    eventSlug: "build-jam-72",
    title: "Quiet Market",
    team: "Soft Lock",
    tagline: "Мини-симулятор биржи доверия без графиков и длинных инструкций.",
    status: "UNDER_REVIEW",
    score: 8.1,
    likes: 156,
    stack: ["Svelte", "Go", "SQLite"],
    repoUrl: "https://gitverse.ru/soft-lock/quiet-market",
    demoUrl: "https://quiet-market.preview.hackjam.local",
    runtime: "READY",
    tags: ["market", "choices", "minimal"],
    teamMembers: ["Марина", "Антон"],
    artifacts: [
      { label: "repo", value: "fallback file" },
      { label: "pdf", value: "rules.pdf" },
      { label: "runtime", value: "pending approval" },
    ],
    changelog: ["v0.4: исправлены роли", "v0.3: добавлены события рынка"],
  },
  {
    slug: "deadline-radar",
    eventSlug: "govtech-hack",
    title: "Deadline Radar",
    team: "Queue Zero",
    tagline: "Календарь дедлайнов с Telegram/Max статусами для муниципальных команд.",
    status: "SUBMITTED",
    score: 7.9,
    likes: 96,
    stack: ["Next.js", "Yandex Cloud", "Redis"],
    repoUrl: "https://gitlab.com/queue-zero/deadline-radar",
    demoUrl: "https://radar.preview.hackjam.local",
    runtime: "BUILDING",
    tags: ["calendar", "telegram", "govtech"],
    teamMembers: ["Павел", "Ева", "Денис"],
    artifacts: [
      { label: "repo", value: "verified" },
      { label: "ics", value: "enabled" },
      { label: "build", value: "worker #12" },
    ],
    changelog: ["v0.2: добавлен ICS", "v0.1: presign upload готов"],
  },
  {
    slug: "caseforge",
    eventSlug: "cloud-arcade",
    title: "CaseForge",
    team: "Stack Garden",
    tagline: "Редактор кейсов компаний с автоматической проверкой критериев.",
    status: "APPROVED",
    score: 9.1,
    likes: 211,
    stack: ["React", "Prisma", "Kubernetes"],
    repoUrl: "https://gitverse.ru/stack-garden/caseforge",
    demoUrl: "https://caseforge.preview.hackjam.local",
    runtime: "LIVE",
    tags: ["b2b", "cases", "moderation"],
    teamMembers: ["Мира", "Глеб", "Соня"],
    artifacts: [
      { label: "repo", value: "verified" },
      { label: "container", value: "approved" },
      { label: "review", value: "jury done" },
    ],
    changelog: ["v1.1: добавлены scorecards", "v1.0: публикация кейса", "v0.7: webhook оплаты"],
  },
];

export const people: DemoPerson[] = [
  {
    handle: "alisa-dev",
    name: "Алиса Нестерова",
    role: "PARTICIPANT",
    headline: "Gameplay engineer, Godot, netcode, fast prototypes",
    reputation: 1280,
    skills: ["Godot", "C#", "Game design", "WebSocket"],
    availability: "ищет команду на 24-72 часа",
    links: [
      { label: "GitHub", href: "https://github.com/alisa-dev" },
      { label: "LinkedIn", href: "https://linkedin.com" },
    ],
  },
  {
    handle: "mira-product",
    name: "Мира Волкова",
    role: "ORGANIZER",
    headline: "Product lead, кейсы, критерии, демо-дни",
    reputation: 2140,
    skills: ["Product", "Research", "Pitch", "B2B"],
    availability: "менторит команды",
    links: [
      { label: "GitHub", href: "https://github.com/mira-product" },
      { label: "LinkedIn", href: "https://linkedin.com" },
    ],
  },
  {
    handle: "denis-ml",
    name: "Денис Карпов",
    role: "JURY",
    headline: "ML engineer, автопроверка, метрики качества",
    reputation: 1895,
    skills: ["Python", "ML", "FastAPI", "Evaluation"],
    availability: "жюри и автопроверка",
    links: [
      { label: "GitLab", href: "https://gitlab.com" },
      { label: "LinkedIn", href: "https://linkedin.com" },
    ],
  },
];

export const teams = [
  {
    slug: "pixel-bureau",
    name: "Pixel Bureau",
    eventSlug: "build-jam-72",
    members: 4,
    neededRoles: ["sound", "backend"],
    match: 92,
    description: "Команда делает кооперативную игру и ищет человека для звука и API.",
  },
  {
    slug: "queue-zero",
    name: "Queue Zero",
    eventSlug: "govtech-hack",
    members: 3,
    neededRoles: ["designer", "frontend"],
    match: 84,
    description: "Сильный backend, нужен интерфейс для муниципальных операторов.",
  },
  {
    slug: "stack-garden",
    name: "Stack Garden",
    eventSlug: "cloud-arcade",
    members: 2,
    neededRoles: ["unity", "3d"],
    match: 78,
    description: "Проверяют контейнерные демо, ищут game artist на короткий спринт.",
  },
];

export const juryQueue = [
  { project: "Trust Loop", criteria: "Gameplay / Impact / Technical", progress: 72, reviewer: "denis-ml" },
  { project: "Signal Town", criteria: "Fun / Runtime / Polish", progress: 68, reviewer: "mira-product" },
  { project: "CaseForge", criteria: "Business / UX / Runtime", progress: 91, reviewer: "denis-ml" },
];

export const companyCases = [
  { company: "Yandex Cloud", title: "Runtime для игровых демо", budget: "650 000 ₽", status: "AWAITING_PAYMENT" },
  { company: "FinOps Lab", title: "Антифрод в быстрых командах", budget: "420 000 ₽", status: "PAID" },
  { company: "CityData", title: "Городские API для школьников", budget: "300 000 ₽", status: "CREATED" },
];

export const moderationItems = [
  { label: "3 проекта ждут проверки файлов", tone: "orange" },
  { label: "7 заявок на участие", tone: "cyan" },
  { label: "2 runtime build требуют просмотра логов", tone: "green" },
];

export const forumThreads: DemoWallThread[] = [
  {
    title: "Нужен sound designer на Build Jam",
    body: "Команда Pixel Bureau закрыла core loop и ищет звук на последние сутки. Нужны короткие UI-сигналы и один тревожный loop.",
    author: "Алиса",
    handle: "alisa-dev",
    likes: 12,
    comments: ["Могу вечером подключиться.", "Есть референсы по стилю?"],
    tag: "team-search",
  },
  {
    title: "Как оформить hackjam.yml для Godot",
    body: "Проверили: export preset + Dockerfile проходят быстрее, если явно указать PORT и health route.",
    author: "Денис",
    handle: "denis-ml",
    likes: 8,
    comments: ["Добавьте пример в docs.", "У нас сработало с nginx."],
    tag: "runtime",
  },
  {
    title: "Критерии жюри: как считать impact",
    body: "Предлагаю смотреть не на размер идеи, а на то, насколько быстро игрок понимает систему через действия.",
    author: "Мира",
    handle: "mira-product",
    likes: 19,
    comments: ["Да, плюс ясность демо.", "Поддерживаю."],
    tag: "jury",
  },
];

export function getEvent(slug: string) {
  return events.find((event) => event.slug === slug);
}

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export function getPerson(handle: string) {
  return people.find((person) => person.handle === handle);
}

export function getProjectsForEvent(eventSlug: string) {
  return projects.filter((project) => project.eventSlug === eventSlug);
}
