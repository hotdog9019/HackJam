import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isGitOAuthProvider, listGitRepositories } from "@/lib/git-oauth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ provider: string }> },
) {
  const session = await getServerSession(authOptions);
  const { provider } = await context.params;

  if (!session?.user?.id) {
    return Response.json({ error: "Нужна авторизация." }, { status: 401 });
  }

  if (!isGitOAuthProvider(provider)) {
    return Response.json({ error: "Провайдер не поддерживается." }, { status: 400 });
  }

  const account = await prisma.integrationAccount.findFirst({
    where: {
      userId: session.user.id,
      kind: "GIT",
      provider,
    },
    select: {
      accessTokenEncrypted: true,
      metadata: true,
      updatedAt: true,
    },
  });

  if (!account) {
    return Response.json({ error: "Git не подключен.", status: "needs_connection" }, { status: 404 });
  }

  try {
    const repos = await listGitRepositories(provider, account.accessTokenEncrypted);
    return Response.json({
      provider,
      repos,
      updatedAt: account.updatedAt,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Не удалось получить репозитории." },
      { status: 502 },
    );
  }
}
