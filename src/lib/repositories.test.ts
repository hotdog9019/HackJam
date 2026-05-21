import { describe, expect, it } from "vitest";
import { getRepoVerificationFile, parseGitRepoUrl } from "@/lib/repositories";

describe("git repository parser", () => {
  it("parses HTTPS GitHub repositories", () => {
    expect(parseGitRepoUrl("https://github.com/acme/game.git")).toEqual({
      provider: "github",
      owner: "acme",
      repo: "game",
      normalizedUrl: "https://github.com/acme/game",
    });
  });

  it("parses SSH GitVerse repositories", () => {
    expect(parseGitRepoUrl("git@gitverse.ru:team/project.git")?.provider).toBe("gitverse");
  });

  it("rejects unknown hosts", () => {
    expect(parseGitRepoUrl("https://example.com/acme/game")).toBeNull();
  });

  it("builds the verification file path", () => {
    expect(getRepoVerificationFile("acme", "game")).toBe("acme/game/.hackjam/verify.json");
  });
});
