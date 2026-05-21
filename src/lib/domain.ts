export const userRoles = [
  "GUEST",
  "PARTICIPANT",
  "ORGANIZER",
  "ADMIN",
  "JURY",
  "SPONSOR",
] as const;

export type UserRole = (typeof userRoles)[number];

export const eventKinds = ["HACKATHON", "GAME_JAM", "QUICK_JAM"] as const;
export type EventKind = (typeof eventKinds)[number];

export const eventVisibilities = ["PUBLIC", "PRIVATE"] as const;
export type EventVisibility = (typeof eventVisibilities)[number];

export const eventTemplateKinds = [
  "GAME_JAM",
  "HACKATHON",
  "CASE_CHAMPIONSHIP",
  "DESIGN_SPRINT",
] as const;
export type EventTemplateKind = (typeof eventTemplateKinds)[number];

export const projectArtifactKinds = [
  "ARCHIVE",
  "DOCUMENT",
  "VIDEO",
  "GIT_REPO",
  "GAME_CONTAINER",
] as const;
export type ProjectArtifactKind = (typeof projectArtifactKinds)[number];

export const submissionStatuses = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "WINNER",
] as const;
export type SubmissionStatus = (typeof submissionStatuses)[number];

export const integrationKinds = [
  "GIT",
  "MESSENGER",
  "CALENDAR",
  "PAYMENT",
  "IDEA",
  "RUNTIME",
] as const;
export type IntegrationKind = (typeof integrationKinds)[number];

export const reputationReasons = [
  "PARTICIPATION",
  "WIN",
  "JURY_SCORE",
  "LIKE",
  "BADGE",
  "MODERATION_PENALTY",
] as const;
export type ReputationReason = (typeof reputationReasons)[number];

export const roleLabels: Record<UserRole, string> = {
  GUEST: "Гость",
  PARTICIPANT: "Участник",
  ORGANIZER: "Организатор",
  ADMIN: "Администратор",
  JURY: "Жюри",
  SPONSOR: "Компания",
};

export const eventKindLabels: Record<EventKind, string> = {
  HACKATHON: "Хакатон",
  GAME_JAM: "Геймджем",
  QUICK_JAM: "Быстрый джем",
};

export const eventVisibilityLabels: Record<EventVisibility, string> = {
  PUBLIC: "Публичный",
  PRIVATE: "Приватный",
};

export const eventTemplateLabels: Record<EventTemplateKind, string> = {
  GAME_JAM: "Гейм-джем",
  HACKATHON: "Хакатон",
  CASE_CHAMPIONSHIP: "Кейс-чемпионат",
  DESIGN_SPRINT: "Дизайн-спринт",
};

export const submissionStatusLabels: Record<SubmissionStatus, string> = {
  DRAFT: "Черновик",
  SUBMITTED: "Отправлено",
  UNDER_REVIEW: "Проверка",
  APPROVED: "Одобрено",
  REJECTED: "Отклонено",
  WINNER: "Победитель",
};
