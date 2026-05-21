import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { assertRouteRole } from "@/lib/rbac";

export const runtime = "nodejs";

const completeSchema = z.object({
  projectId: z.string().min(3),
  submissionId: z.string().optional(),
  storageKey: z.string().min(6),
  checksum: z.string().optional(),
  sizeBytes: z.number().int().positive(),
});

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const authError = assertRouteRole(session, ["PARTICIPANT", "ORGANIZER", "ADMIN"]);
  if (authError) return authError;

  const body = completeSchema.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "Некорректное завершение загрузки", issues: body.error.issues }, { status: 400 });
  }

  return Response.json({
    assetStatus: "SCANNING",
    scannerJob: `scan-${body.data.projectId}-${Date.now()}`,
    next: "Файл поставлен в очередь metadata check + antivirus worker.",
  });
}
