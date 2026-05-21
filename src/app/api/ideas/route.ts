import { z } from "zod";
import { stubIdeaProvider } from "@/lib/adapters";

export const runtime = "nodejs";

const ideaSchema = z.object({
  theme: z.string().min(2).max(120),
  count: z.number().int().min(1).max(8).default(5),
});

export async function POST(request: Request) {
  const body = ideaSchema.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "Некорректная тема", issues: body.error.issues }, { status: 400 });
  }

  const result = await stubIdeaProvider.generateIdeas(body.data.theme, body.data.count);
  return Response.json({ result });
}
