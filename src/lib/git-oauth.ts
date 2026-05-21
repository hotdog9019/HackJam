import crypto from "node:crypto";
import { z } from "zod";
import { decryptSecret, encryptSecret, signPayload, verifySignature } from "@/lib/secret-crypto";
import type { ParsedRepo } from "@/lib/repositories";

export type GitOAuthProvider = "github" | "gitlab" | "gitverse";

export const gitOAuthProviders = ["github", "gitlab", "gitverse"] as const;

export type GitProviderStatus = "connected" | "needs_env" | "ready" | "expired";

export type GitRepository = {
  provider: GitOAuthProvider;
  id: string;
  name: string;
  fullName: string;
  owner: string;
  repo: string;
  url: string;
  private: boolean;
  defaultBranch?: string | null;
  updatedAt?: string | null;
};

type GitProviderConfig = {
  provider: GitOAuthProvider;
  label: string;
  clientId?: string;
  clientSecret?: string;
  authorizeUrl: string;
  tokenUrl: string;
  userUrl: string;
  repoApiUrl(owner: string, repo: string): string;
  reposApiUrl: string;
  scope: string;
};

const oauthStateSchema = z.object({
  provider: z.enum(gitOAuthProviders),
  userId: z.string().min(1),
  expiresAt: z.number().int(),
  nonce: z.string().min(8),
  returnTo: z.string().startsWith("/").optional(),
});

export type GitOAuthState = z.infer<typeof oauthStateSchema>;

const gitVerseApiBase = process.env.GITVERSE_API_URL ?? "https://api.gitverse.ru";
const gitVerseAccept = "application/vnd.gitverse.object+json;version=latest";

export function isGitOAuthProvider(provider: string): provider is GitOAuthProvider {
  return gitOAuthProviders.includes(provider as GitOAuthProvider);
}

export function getGitProviderConfig(provider: GitOAuthProvider): GitProviderConfig {
  const configs: Record<GitOAuthProvider, GitProviderConfig> = {
    github: {
      provider: "github",
      label: "GitHub",
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      authorizeUrl: "https://github.com/login/oauth/authorize",
      tokenUrl: "https://github.com/login/oauth/access_token",
      userUrl: "https://api.github.com/user",
      repoApiUrl: (owner, repo) => `https://api.github.com/repos/${owner}/${repo}`,
      reposApiUrl: "https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member",
      scope: "read:user repo",
    },
    gitlab: {
      provider: "gitlab",
      label: "GitLab",
      clientId: process.env.GITLAB_CLIENT_ID,
      clientSecret: process.env.GITLAB_CLIENT_SECRET,
      authorizeUrl: "https://gitlab.com/oauth/authorize",
      tokenUrl: "https://gitlab.com/oauth/token",
      userUrl: "https://gitlab.com/api/v4/user",
      repoApiUrl: (owner, repo) => `https://gitlab.com/api/v4/projects/${encodeURIComponent(`${owner}/${repo}`)}`,
      reposApiUrl: "https://gitlab.com/api/v4/projects?membership=true&simple=true&per_page=100&order_by=last_activity_at&sort=desc",
      scope: "read_user read_api read_repository",
    },
    gitverse: {
      provider: "gitverse",
      label: "GitVerse",
      clientId: process.env.GITVERSE_CLIENT_ID,
      clientSecret: process.env.GITVERSE_CLIENT_SECRET,
      authorizeUrl: process.env.GITVERSE_AUTHORIZE_URL ?? "https://gitverse.ru/oauth/authorize",
      tokenUrl: process.env.GITVERSE_TOKEN_URL ?? "https://gitverse.ru/oauth/token",
      userUrl: process.env.GITVERSE_USER_URL ?? `${gitVerseApiBase}/user`,
      repoApiUrl: (owner, repo) => `${gitVerseApiBase}/repos/${owner}/${repo}`,
      reposApiUrl: `${gitVerseApiBase}/user/repos?per_page=100`,
      scope: process.env.GITVERSE_SCOPE ?? "read:user read:repo",
    },
  };

  return configs[provider];
}

export function getOAuthBaseUrl() {
  return (process.env.NEXTAUTH_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
}

export function getGitRedirectUri(provider: GitOAuthProvider) {
  return `${getOAuthBaseUrl()}/api/integrations/git/${provider}/callback`;
}

export function providerHasEnv(provider: GitOAuthProvider) {
  const config = getGitProviderConfig(provider);
  return Boolean(config.clientId && config.clientSecret);
}

export function getProviderMissingEnv(provider: GitOAuthProvider) {
  const upper = provider.toUpperCase();
  const config = getGitProviderConfig(provider);
  return [
    config.clientId ? null : `${upper}_CLIENT_ID`,
    config.clientSecret ? null : `${upper}_CLIENT_SECRET`,
  ].filter((item): item is string => Boolean(item));
}

export function createGitOAuthState(input: Omit<GitOAuthState, "expiresAt" | "nonce">) {
  const payload: GitOAuthState = {
    ...input,
    expiresAt: Date.now() + 10 * 60 * 1000,
    nonce: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${signPayload(encoded)}`;
}

export function parseGitOAuthState(value: string): GitOAuthState | null {
  const [encoded, signature] = value.split(".");
  if (!encoded || !signature || !verifySignature(encoded, signature)) return null;

  try {
    const payload = oauthStateSchema.parse(JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")));
    if (payload.expiresAt < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function buildGitAuthorizeUrl(provider: GitOAuthProvider, userId: string, returnTo?: string) {
  const config = getGitProviderConfig(provider);
  if (!config.clientId || !config.clientSecret) {
    return null;
  }

  const url = new URL(config.authorizeUrl);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", getGitRedirectUri(provider));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", config.scope);
  url.searchParams.set("state", createGitOAuthState({ provider, userId, returnTo }));
  return url.toString();
}

export async function exchangeGitCode(provider: GitOAuthProvider, code: string) {
  const config = getGitProviderConfig(provider);
  if (!config.clientId || !config.clientSecret) {
    throw new Error("Git OAuth provider is not configured.");
  }

  const response = await fetch(config.tokenUrl, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: getGitRedirectUri(provider),
    }),
  });

  if (!response.ok) {
    throw new Error(`Git OAuth token exchange failed: ${response.status}`);
  }

  const payload = await response.json() as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    token_type?: string;
  };

  if (!payload.access_token) {
    throw new Error("Git OAuth token response has no access_token.");
  }

  return payload;
}

export async function fetchGitIdentity(provider: GitOAuthProvider, accessToken: string) {
  const config = getGitProviderConfig(provider);
  const response = await fetch(config.userUrl, {
    headers: getGitApiHeaders(provider, accessToken),
  });

  if (!response.ok) {
    throw new Error(`Git identity request failed: ${response.status}`);
  }

  const payload = await response.json() as Record<string, unknown>;
  const externalId = String(payload.id ?? payload.username ?? payload.login ?? "");
  const login = String(payload.login ?? payload.username ?? payload.name ?? externalId);

  if (!externalId) {
    throw new Error("Git identity response has no id.");
  }

  return { externalId, login, raw: payload };
}

export function encryptGitTokens(input: { accessToken: string; refreshToken?: string | null }) {
  return {
    accessTokenEncrypted: encryptSecret(input.accessToken),
    refreshTokenEncrypted: input.refreshToken ? encryptSecret(input.refreshToken) : null,
  };
}

export function getGitApiHeaders(provider: GitOAuthProvider, accessToken: string) {
  return {
    accept: provider === "gitverse" ? gitVerseAccept : "application/json",
    authorization: `Bearer ${accessToken}`,
    "user-agent": "HackJam",
  };
}

export async function verifyRepoWithOAuth(repo: ParsedRepo, accessTokenEncrypted: string | null | undefined) {
  const token = decryptSecret(accessTokenEncrypted);
  if (!token) {
    return { verified: false, method: "oauth", error: "missing token" };
  }

  const config = getGitProviderConfig(repo.provider);
  const response = await fetch(config.repoApiUrl(repo.owner, repo.repo), {
    headers: getGitApiHeaders(repo.provider, token),
  });

  return {
    verified: response.ok,
    method: "oauth",
    error: response.ok ? null : `repo api ${response.status}`,
  };
}

function textValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function booleanValue(value: unknown) {
  return typeof value === "boolean" ? value : false;
}

function getNestedText(input: Record<string, unknown>, key: string) {
  const value = input[key];
  if (!value || typeof value !== "object") {
    return "";
  }

  const nested = value as Record<string, unknown>;
  return textValue(nested.login) || textValue(nested.username) || textValue(nested.name);
}

export function normalizeGitRepository(provider: GitOAuthProvider, input: Record<string, unknown>): GitRepository | null {
  if (provider === "github") {
    const fullName = textValue(input.full_name);
    const [owner, repo] = fullName.split("/");
    const url = textValue(input.html_url);

    if (!owner || !repo || !url) {
      return null;
    }

    return {
      provider,
      id: String(input.id ?? fullName),
      name: textValue(input.name) || repo,
      fullName,
      owner,
      repo,
      url,
      private: booleanValue(input.private),
      defaultBranch: textValue(input.default_branch) || null,
      updatedAt: textValue(input.updated_at) || null,
    };
  }

  if (provider === "gitlab") {
    const pathWithNamespace = textValue(input.path_with_namespace);
    const [owner, repo] = pathWithNamespace.split("/");
    const url = textValue(input.web_url);

    if (!owner || !repo || !url) {
      return null;
    }

    return {
      provider,
      id: String(input.id ?? pathWithNamespace),
      name: textValue(input.name) || repo,
      fullName: pathWithNamespace,
      owner,
      repo,
      url,
      private: textValue(input.visibility) !== "public",
      defaultBranch: textValue(input.default_branch) || null,
      updatedAt: textValue(input.last_activity_at) || null,
    };
  }

  const owner = getNestedText(input, "owner") || textValue(input.owner) || textValue(input.namespace);
  const repo = textValue(input.name) || textValue(input.path);
  const fullName = textValue(input.full_name) || textValue(input.path_with_namespace) || (owner && repo ? `${owner}/${repo}` : "");
  const url = textValue(input.html_url) || textValue(input.web_url) || textValue(input.clone_url) || (fullName ? `https://gitverse.ru/${fullName}` : "");

  if (!owner || !repo || !url) {
    return null;
  }

  return {
    provider,
    id: String(input.id ?? fullName),
    name: repo,
    fullName,
    owner,
    repo,
    url,
    private: booleanValue(input.private) || textValue(input.visibility) === "private",
    defaultBranch: textValue(input.default_branch) || null,
    updatedAt: textValue(input.updated_at) || textValue(input.last_activity_at) || null,
  };
}

export async function listGitRepositories(provider: GitOAuthProvider, accessTokenEncrypted: string | null | undefined) {
  const token = decryptSecret(accessTokenEncrypted);
  if (!token) {
    throw new Error("missing token");
  }

  const config = getGitProviderConfig(provider);
  const response = await fetch(config.reposApiUrl, {
    headers: getGitApiHeaders(provider, token),
  });

  if (!response.ok) {
    throw new Error(`repos api ${response.status}`);
  }

  const payload = await response.json() as unknown;
  const items = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as { items?: unknown }).items)
      ? (payload as { items: unknown[] }).items
      : [];

  return items
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => normalizeGitRepository(provider, item))
    .filter((item): item is GitRepository => Boolean(item));
}
