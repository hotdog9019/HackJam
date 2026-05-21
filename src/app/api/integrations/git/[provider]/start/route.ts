import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { buildGitAuthorizeUrl, isGitOAuthProvider } from "@/lib/git-oauth";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> },
) {
  const session = await getServerSession(authOptions);
  const { provider } = await context.params;
  const requestUrl = new URL(request.url);
  const returnTo = requestUrl.searchParams.get("returnTo") ?? (session?.user?.handle ? `/profile/${session.user.handle}` : "/auth");
  const baseUrl = process.env.NEXTAUTH_URL ?? "http://127.0.0.1:3000";

  if (!session?.user?.id) {
    return NextResponse.redirect(new URL("/auth?status=login-required", baseUrl));
  }

  if (!isGitOAuthProvider(provider)) {
    return NextResponse.redirect(new URL("/auth?git=unsupported", baseUrl));
  }

  const authorizeUrl = buildGitAuthorizeUrl(provider, session.user.id, returnTo.startsWith("/") ? returnTo : undefined);
  if (!authorizeUrl) {
    return NextResponse.redirect(new URL(`/integrations/git/${provider}/setup`, baseUrl));
  }

  return NextResponse.redirect(authorizeUrl);
}
