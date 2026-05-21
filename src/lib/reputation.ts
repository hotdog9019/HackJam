import type { ReputationReason } from "@/lib/domain";

export type ReputationEntry = {
  reason: ReputationReason;
  points?: number;
};

export const reputationDefaults: Record<ReputationReason, number> = {
  PARTICIPATION: 20,
  WIN: 250,
  JURY_SCORE: 0,
  LIKE: 1,
  BADGE: 40,
  MODERATION_PENALTY: -75,
};

export function scoreReputation(entries: ReputationEntry[]) {
  return entries.reduce((sum, entry) => {
    return sum + (entry.points ?? reputationDefaults[entry.reason]);
  }, 0);
}

export function pointsFromJuryScore(score: number) {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.round(score * 10));
}
