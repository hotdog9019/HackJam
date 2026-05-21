import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildGitAuthorizeUrl,
  createGitOAuthState,
  getGitApiHeaders,
  getGitProviderConfig,
  normalizeGitRepository,
  parseGitOAuthState,
  providerHasEnv,
} from "@/lib/git-oauth";

describe("git oauth helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("signs and verifies oauth state", () => {
    const state = createGitOAuthState({ provider: "github", userId: "user_1" });
    const parsed = parseGitOAuthState(state);

    expect(parsed?.provider).toBe("github");
    expect(parsed?.userId).toBe("user_1");
    expect(parseGitOAuthState(`${state}x`)).toBeNull();
  });

  it("guards provider config by env", () => {
    expect(providerHasEnv("github")).toBe(false);

    vi.stubEnv("GITHUB_CLIENT_ID", "client");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "secret");

    expect(providerHasEnv("github")).toBe(true);
    expect(buildGitAuthorizeUrl("github", "user_1")).toContain("github.com/login/oauth/authorize");
  });

  it("keeps return path in oauth state", () => {
    vi.stubEnv("GITHUB_CLIENT_ID", "client");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "secret");

    const authorizeUrl = buildGitAuthorizeUrl("github", "user_1", "/profile/demo-participant");
    const state = new URL(authorizeUrl ?? "").searchParams.get("state");

    expect(state).toBeTruthy();
    expect(parseGitOAuthState(state ?? "")?.returnTo).toBe("/profile/demo-participant");
  });

  it("uses the GitVerse public API defaults and media type", () => {
    expect(getGitProviderConfig("gitverse").userUrl).toBe("https://api.gitverse.ru/user");
    expect(getGitProviderConfig("gitverse").reposApiUrl).toBe("https://api.gitverse.ru/user/repos?per_page=100");
    expect(getGitApiHeaders("gitverse", "token").accept).toBe("application/vnd.gitverse.object+json;version=latest");
  });

  it("normalizes repository payloads from providers", () => {
    expect(normalizeGitRepository("github", {
      id: 1,
      name: "game",
      full_name: "acme/game",
      html_url: "https://github.com/acme/game",
      private: true,
      default_branch: "main",
      updated_at: "2026-05-20T10:00:00Z",
    })).toMatchObject({
      provider: "github",
      fullName: "acme/game",
      owner: "acme",
      repo: "game",
      private: true,
    });

    expect(normalizeGitRepository("gitlab", {
      id: 2,
      name: "tool",
      path_with_namespace: "team/tool",
      web_url: "https://gitlab.com/team/tool",
      visibility: "public",
    })).toMatchObject({
      provider: "gitlab",
      fullName: "team/tool",
      private: false,
    });

    expect(normalizeGitRepository("gitverse", {
      id: 3,
      name: "runner",
      full_name: "team/runner",
      html_url: "https://gitverse.ru/team/runner",
      owner: { login: "team" },
      private: false,
      default_branch: "main",
    })).toMatchObject({
      provider: "gitverse",
      fullName: "team/runner",
      owner: "team",
      repo: "runner",
      private: false,
    });
  });
});
