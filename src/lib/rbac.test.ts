import { describe, expect, it } from "vitest";
import { assertActionRole, getSessionRole, hasRole } from "@/lib/rbac";

describe("rbac", () => {
  it("normalizes missing sessions to guest", () => {
    expect(getSessionRole(null)).toBe("GUEST");
  });

  it("checks explicit allowed roles", () => {
    expect(hasRole({ user: { id: "1", role: "JURY" } }, ["JURY", "ADMIN"])).toBe(true);
    expect(hasRole({ user: { id: "1", role: "SPONSOR" } }, ["JURY", "ADMIN"])).toBe(false);
  });

  it("throws for forbidden server actions", () => {
    expect(() => assertActionRole({ user: { id: "1", role: "SPONSOR" } }, ["ADMIN"])).toThrow("Недостаточно");
  });
});
