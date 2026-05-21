import { NextResponse } from "next/server";
import {
  encryptGitTokens,
  exchangeGitCode,
  fetchGitIdentity,
  isGitOAuthProvider,
  parseGitOAuthState,
} from "@/lib/git-oauth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function appUrl(path: string) {
  const base = process.env.NEXTAUTH_URL ?? "http://127.0.0.1:3000";
  return new URL(path, base);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> },
) {
  const { provider } = await context.params;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const stateValue = url.searchParams.get("state");

  if (!isGitOAuthProvider(provider) || !code || !stateValue) {
    return NextResponse.redirect(appUrl("/auth?git=bad-callback"));
  }

  const state = parseGitOAuthState(stateValue);
  if (!state || state.provider !== provider) {
    return NextResponse.redirect(appUrl("/auth?git=bad-state"));
  }

  try {
    const tokenPayload = await exchangeGitCode(provider, code);
    const identity = await fetchGitIdentity(provider, tokenPayload.access_token ?? "");
    const encrypted = encryptGitTokens({
      accessToken: tokenPayload.access_token ?? "",
      refreshToken: tokenPayload.refresh_token,
    });

    await prisma.integrationAccount.upsert({
      where: {
        provider_externalId: {
          provider,
          externalId: identity.externalId,
        },
      },
      create: {
        userId: state.userId,
        kind: "GIT",
        provider,
        externalId: identity.externalId,
        accessTokenEncrypted: encrypted.accessTokenEncrypted,
        refreshTokenEncrypted: encrypted.refreshTokenEncrypted,
        metadata: {
          login: identity.login,
          scope: tokenPayload.scope ?? null,
          tokenType: tokenPayload.token_type ?? null,
          expiresAt: tokenPayload.expires_in ? new Date(Date.now() + tokenPayload.expires_in * 1000).toISOString() : null,
        },
      },
      update: {
        userId: state.userId,
        accessTokenEncrypted: encrypted.accessTokenEncrypted,
        refreshTokenEncrypted: encrypted.refreshTokenEncrypted,
        metadata: {
          login: identity.login,
          scope: tokenPayload.scope ?? null,
          tokenType: tokenPayload.token_type ?? null,
          expiresAt: tokenPayload.expires_in ? new Date(Date.now() + tokenPayload.expires_in * 1000).toISOString() : null,
        },
      },
    });

    return NextResponse.redirect(appUrl(`${state.returnTo ?? "/auth"}?git=${provider}&status=connected`));
  } catch (error) {
    console.error(error);
    return NextResponse.redirect(appUrl(`/auth?git=${provider}&status=failed`));
  }
}
