import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { createStubGitAdapter, stubCalendarAdapter, stubMessengerAdapter } from "@/lib/adapters";
import { assertRouteRole } from "@/lib/rbac";

export const runtime = "nodejs";

const callbackSchema = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  repoUrl: z.string().optional(),
  deadline: z.string().datetime().optional(),
  message: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ provider: string }> },
) {
  const session = await getServerSession(authOptions);
  const authError = assertRouteRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN", "SPONSOR"]);
  if (authError) return authError;

  const { provider } = await context.params;
  const body = callbackSchema.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "Некорректный callback", issues: body.error.issues }, { status: 400 });
  }

  if (provider === "github" || provider === "gitlab" || provider === "gitverse") {
    const repoUrl = body.data.repoUrl;
    if (!repoUrl) {
      return Response.json({ error: "repoUrl обязателен для Git-интеграции" }, { status: 400 });
    }

    const result = await createStubGitAdapter(provider).verifyRepo(repoUrl);
    return Response.json({ provider, kind: "GIT", result });
  }

  if (provider === "telegram" || provider === "max") {
    const result = await stubMessengerAdapter.sendStatus(session?.user?.id ?? "unknown", body.data.message ?? "status");
    return Response.json({ provider, kind: "MESSENGER", result });
  }

  if (provider === "google-calendar" || provider === "yandex-calendar" || provider === "ics") {
    const deadline = body.data.deadline ? new Date(body.data.deadline) : new Date();
    const result = await stubCalendarAdapter.syncDeadline(body.data.state ?? "event", deadline);
    return Response.json({ provider, kind: "CALENDAR", result });
  }

  return Response.json({ error: "Провайдер не поддерживается" }, { status: 404 });
}
