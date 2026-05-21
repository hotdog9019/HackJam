import { describe, expect, it } from "vitest";
import {
  detectJudgeConflicts,
  eventTemplates,
  hashInviteCode,
  isEmailAllowedForDomains,
  materializeTemplateStages,
  parseDomainList,
  validatePrivateEventAccess,
  validateStageOrder,
  verifyInviteCode,
} from "@/lib/event-organization";

describe("event organization", () => {
  it("materializes all starter templates with tracks and ordered stages", () => {
    const startsAt = new Date("2026-06-01T10:00:00Z");
    const endsAt = new Date("2026-06-04T10:00:00Z");

    for (const template of Object.values(eventTemplates)) {
      const stages = materializeTemplateStages(template, startsAt, endsAt);

      expect(template.tracks.length).toBeGreaterThanOrEqual(3);
      expect(stages.length).toBe(3);
      expect(validateStageOrder(stages).ok).toBe(true);
    }
  });

  it("validates invite codes without storing raw codes", () => {
    const hash = hashInviteCode("MIREA-PRIVATE", "test-secret");
    const runtimeHash = hashInviteCode("beta");

    expect(hash).not.toContain("MIREA-PRIVATE");
    expect(hashInviteCode("mirea-private", "test-secret")).toBe(hash);
    expect(verifyInviteCode("beta", runtimeHash)).toBe(true);
  });

  it("allows private events by invite code or email domain", () => {
    const inviteCodeHash = hashInviteCode("beta");
    const policy = {
      visibility: "PRIVATE" as const,
      inviteCodeHash,
      allowedEmailDomains: ["mirea.ru"],
    };

    expect(validatePrivateEventAccess(policy, "user@example.com", "beta").allowed).toBe(true);
    expect(validatePrivateEventAccess(policy, "student@mirea.ru").allowed).toBe(true);
    expect(validatePrivateEventAccess(policy, "user@example.com").allowed).toBe(false);
  });

  it("parses and matches domain allowlists", () => {
    const domains = parseDomainList(" @mirea.ru, company.dev\nbad ");

    expect(domains).toEqual(["mirea.ru", "company.dev"]);
    expect(isEmailAllowedForDomains("team@labs.mirea.ru", domains)).toBe(true);
    expect(isEmailAllowedForDomains("team@example.com", domains)).toBe(false);
  });

  it("blocks judge conflicts with registrations and teams", () => {
    const result = detectJudgeConflicts({
      judgeId: "user_1",
      registrations: [{ userId: "user_1", status: "APPROVED" }],
      teams: [
        {
          captainId: "user_2",
          members: [{ userId: "user_1", status: "ACTIVE" }],
        },
      ],
    });

    expect(result.hasConflict).toBe(true);
    expect(result.reasons).toHaveLength(2);
  });

  it("rejects overlapping stages", () => {
    const result = validateStageOrder([
      { startsAt: new Date("2026-06-01T10:00:00Z"), endsAt: new Date("2026-06-01T12:00:00Z") },
      { startsAt: new Date("2026-06-01T11:00:00Z"), endsAt: new Date("2026-06-01T14:00:00Z") },
    ]);

    expect(result.ok).toBe(false);
  });
});
