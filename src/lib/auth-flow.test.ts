import { describe, expect, it } from "vitest";
import {
  buildMagicLoginUrl,
  createRawMagicToken,
  getMagicTokenExpiry,
  handleSchema,
  hashMagicToken,
  registerUserSchema,
} from "@/lib/auth-flow";

describe("auth flow helpers", () => {
  it("validates registration input and normalizes handle/email", () => {
    const parsed = registerUserSchema.parse({
      name: "Test User",
      handle: "Test-User",
      email: "USER@HACKJAM.DEV",
      password: "HackJam123!",
    });

    expect(parsed.handle).toBe("test-user");
    expect(parsed.email).toBe("user@hackjam.dev");
  });

  it("rejects unsafe handles and weak passwords", () => {
    expect(() => handleSchema.parse("-bad")).toThrow();
    expect(() => registerUserSchema.parse({
      name: "Test User",
      handle: "good-handle",
      email: "user@hackjam.dev",
      password: "password",
    })).toThrow();
  });

  it("creates hashable one-time magic tokens with a 15 minute expiry", () => {
    const token = createRawMagicToken();
    const expires = getMagicTokenExpiry(new Date("2026-05-20T10:00:00.000Z"));

    expect(token.length).toBeGreaterThan(20);
    expect(hashMagicToken(token)).toHaveLength(64);
    expect(expires.toISOString()).toBe("2026-05-20T10:15:00.000Z");
    expect(buildMagicLoginUrl(token)).toContain(encodeURIComponent(token));
  });
});
