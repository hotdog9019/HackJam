import type { IntegrationKind } from "@/lib/domain";
import { parseGitRepoUrl } from "@/lib/repositories";
import { buildRuntimeNamespace, type GameRuntimeRequest } from "@/lib/runtime-contract";

export type AdapterResult<T> =
  | { ok: true; data: T; stubbed?: boolean }
  | { ok: false; error: string; stubbed?: boolean };

export type GitProviderAdapter = {
  kind: "GIT";
  provider: "github" | "gitlab" | "gitverse";
  verifyRepo(url: string, expectedOwner?: string): Promise<AdapterResult<{ verified: boolean; method: string }>>;
};

export type MessengerAdapter = {
  kind: "MESSENGER";
  provider: "telegram" | "max" | "email";
  sendStatus(userId: string, message: string): Promise<AdapterResult<{ queued: boolean }>>;
};

export type CalendarAdapter = {
  kind: "CALENDAR";
  provider: "google" | "yandex" | "ics";
  syncDeadline(eventId: string, deadline: Date): Promise<AdapterResult<{ externalId: string }>>;
};

export type PaymentAdapter = {
  kind: "PAYMENT";
  provider: "yookassa";
  createInvoice(input: { amountKopecks: number; description: string; returnUrl: string }): Promise<AdapterResult<{ invoiceUrl: string }>>;
};

export type RuntimeAdapter = {
  kind: "RUNTIME";
  provider: "yandex-k8s";
  deployGame(input: GameRuntimeRequest): Promise<AdapterResult<{ namespace: string; previewUrl: string; status: string }>>;
};

export type IdeaProvider = {
  kind: "IDEA";
  provider: "stub" | "llm";
  generateIdeas(theme: string, count?: number): Promise<AdapterResult<string[]>>;
};

export function integrationIsEnabled(kind: IntegrationKind, provider: string) {
  const key = `ENABLE_${kind}_${provider}`.toUpperCase().replace(/[^A-Z0-9_]/g, "_");
  return process.env[key] === "true";
}

export function createStubGitAdapter(provider: GitProviderAdapter["provider"]): GitProviderAdapter {
  return {
    kind: "GIT",
    provider,
    async verifyRepo(url, expectedOwner) {
      const repo = parseGitRepoUrl(url);
      if (!repo || repo.provider !== provider) {
        return { ok: false, error: "Неподдерживаемая или некорректная ссылка на репозиторий.", stubbed: true };
      }

      if (expectedOwner && repo.owner.toLowerCase() !== expectedOwner.toLowerCase()) {
        return { ok: false, error: "Владелец репозитория не совпадает с профилем.", stubbed: true };
      }

      return { ok: true, data: { verified: true, method: ".hackjam/verify.json" }, stubbed: true };
    },
  };
}

export const stubMessengerAdapter: MessengerAdapter = {
  kind: "MESSENGER",
  provider: "telegram",
  async sendStatus() {
    return { ok: true, data: { queued: true }, stubbed: true };
  },
};

export const stubCalendarAdapter: CalendarAdapter = {
  kind: "CALENDAR",
  provider: "ics",
  async syncDeadline(eventId) {
    return { ok: true, data: { externalId: `ics-${eventId}` }, stubbed: true };
  },
};

export const stubPaymentAdapter: PaymentAdapter = {
  kind: "PAYMENT",
  provider: "yookassa",
  async createInvoice(input) {
    return {
      ok: true,
      data: { invoiceUrl: `/payments/stub?amount=${input.amountKopecks}` },
      stubbed: true,
    };
  },
};

export const stubRuntimeAdapter: RuntimeAdapter = {
  kind: "RUNTIME",
  provider: "yandex-k8s",
  async deployGame(input) {
    const namespace = buildRuntimeNamespace(input.projectId);
    return {
      ok: true,
      data: {
        namespace,
        previewUrl: `https://${namespace}.preview.hackjam.local`,
        status: "REQUESTED",
      },
      stubbed: true,
    };
  },
};

export const stubIdeaProvider: IdeaProvider = {
  kind: "IDEA",
  provider: "stub",
  async generateIdeas(theme, count = 5) {
    const seeds = [
      "кооперативный симулятор",
      "инструмент для команд",
      "игра с асимметричными ролями",
      "визуальный конструктор",
      "AI-помощник для прототипов",
      "социальная механика доверия",
    ];

    return {
      ok: true,
      data: seeds.slice(0, count).map((seed, index) => `${theme}: ${seed} #${index + 1}`),
      stubbed: true,
    };
  },
};
