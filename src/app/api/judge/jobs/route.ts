import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { assertRouteRole } from "@/lib/rbac";
import { pointsFromJuryScore } from "@/lib/reputation";

export const runtime = "nodejs";

const judgeJobSchema = z.object({
  projectId: z.string().min(3),
  submissionId: z.string().optional(),
  score: z.number().min(0).max(10),
  criteria: z.record(z.string(), z.number().min(0).max(10)).default({}),
  comment: z.string().max(2000).optional(),
});

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const authError = assertRouteRole(session, ["JURY", "ORGANIZER", "ADMIN"]);
  if (authError) return authError;

  const body = judgeJobSchema.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "Некорректная оценка", issues: body.error.issues }, { status: 400 });
  }

  return Response.json({
    reviewStatus: "QUEUED",
    projectId: body.data.projectId,
    reputationDelta: pointsFromJuryScore(body.data.score),
    next: "Оценка будет сохранена в JuryReview и ReputationLedger.",
  });
}
