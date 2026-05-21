import { getServerSession } from "next-auth";
import { GitBranch } from "lucide-react";
import { Badge } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import { gitOAuthProviders, getGitProviderConfig, providerHasEnv } from "@/lib/git-oauth";
import { prisma } from "@/lib/prisma";

export async function GitProviderPanel() {
  const session = await getServerSession(authOptions);
  const accounts = session?.user?.id
    ? await prisma.integrationAccount.findMany({
        where: {
          userId: session.user.id,
          kind: "GIT",
        },
        select: {
          provider: true,
          metadata: true,
          updatedAt: true,
        },
      }).catch(() => [])
    : [];

  return (
    <div className="mt-5 space-y-3">
      {gitOAuthProviders.map((provider) => {
        const config = getGitProviderConfig(provider);
        const account = accounts.find((item) => item.provider === provider);
        const hasEnv = providerHasEnv(provider);
        const status = account ? "connected" : hasEnv ? "connect" : "setup";
        const href = session?.user?.id
          ? `/api/integrations/git/${provider}/start?returnTo=${encodeURIComponent(session.user.handle ? `/profile/${session.user.handle}` : "/auth")}`
          : "/auth";

        return (
          <a
            key={provider}
            href={href}
            className="focus-ring flex items-center justify-between gap-3 rounded-[7px] border border-white/10 bg-white/[0.035] p-3 transition hover:border-white/20"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <GitBranch size={16} aria-hidden="true" />
              {account ? `${config.label} linked` : `Подключить ${config.label}`}
            </span>
            <Badge tone={account ? "green" : "neutral"}>{status}</Badge>
          </a>
        );
      })}
    </div>
  );
}
