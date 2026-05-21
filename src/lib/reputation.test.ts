import { describe, expect, it } from "vitest";
import { pointsFromJuryScore, scoreReputation } from "@/lib/reputation";

describe("reputation ledger", () => {
  it("scores events by ledger entries", () => {
    expect(
      scoreReputation([
        { reason: "PARTICIPATION" },
        { reason: "LIKE" },
        { reason: "BADGE", points: 25 },
        { reason: "MODERATION_PENALTY" },
      ]),
    ).toBe(-29);
  });

  it("converts jury score to points", () => {
    expect(pointsFromJuryScore(8.7)).toBe(87);
  });
});
