import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { stubRuntimeAdapter } from "@/lib/adapters";
import { assertRouteRole } from "@/lib/rbac";
import { gameRuntimeRequestSchema } from "@/lib/runtime-contract";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  const session = await getServerSession(authOptions);
  const authError = assertRouteRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN"]);
  if (authError) return authError;

  const { projectId } = await context.params;
  const json = await request.json();
  const body = gameRuntimeRequestSchema.safeParse({ ...json, projectId });

  if (!body.success) {
    return Response.json({ error: "Некорректный runtime contract", issues: body.error.issues }, { status: 400 });
  }

  const result = await stubRuntimeAdapter.deployGame(body.data);
  return Response.json({
    result,
    securityProfile: {
      namespacePerProject: true,
      nonRoot: true,
      hostMounts: false,
      limitedEgress: true,
      quotas: {
        cpuLimitMillicores: body.data.cpuLimitMillicores,
        memoryLimitMb: body.data.memoryLimitMb,
        ttlHours: body.data.ttlHours,
      },
    },
  });
}
