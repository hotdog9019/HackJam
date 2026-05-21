import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, ExternalLink, GitBranch } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { GitVerseTokenForm } from "@/components/git/gitverse-token-form";
import { Badge, IconButtonLink, Panel, SectionTitle } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import {
  getGitProviderConfig,
  getGitRedirectUri,
  getProviderMissingEnv,
  isGitOAuthProvider,
} from "@/lib/git-oauth";

function oauthAppUrl(provider: string) {
  if (provider === "github") return "https://github.com/settings/developers";
  if (provider === "gitlab") return "https://gitlab.com/-/user_settings/applications";
  if (provider === "gitverse") return "https://gitverse.ru/profile/applications";
  return "#";
}

function tokenGuideUrl(provider: string) {
  if (provider === "gitverse") return "https://gitverse.ru/docs/collaborative/authentification/tokens/";
  return oauthAppUrl(provider);
}

export default async function GitProviderSetupPage({ params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isGitOAuthProvider(provider)) {
    notFound();
  }

  const config = getGitProviderConfig(provider);
  const callbackUrl = getGitRedirectUri(provider);
  const missing = getProviderMissingEnv(provider);
  const clientIdKey = `${provider.toUpperCase()}_CLIENT_ID`;
  const clientSecretKey = `${provider.toUpperCase()}_CLIENT_SECRET`;
  const session = await getServerSession(authOptions);
  const isGitVerse = provider === "gitverse";

  return (
    <AppShell>
      <div className="space-y-5">
        <Panel className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral">git oauth</Badge>
                {isGitVerse ? <Badge tone="neutral">token mode</Badge> : null}
                <Badge tone={missing.length === 0 ? "green" : "orange"}>{missing.length === 0 ? "ready" : "needs env"}</Badge>
              </div>
              <h1 className="mt-7 text-4xl font-semibold leading-none text-white sm:text-6xl">
                Подключение {config.label}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-stone-400">
                {isGitVerse
                  ? "GitVerse можно подключить без OAuth app: создай personal token с доступом к Public API/репозиториям и вставь его ниже."
                  : `Кнопка будет открывать OAuth-экран ${config.label}. Для этого локальному проекту нужны client id и secret.`}
              </p>
            </div>
            <IconButtonLink href="/auth" label="Назад" icon={ArrowLeft} />
          </div>
        </Panel>

        <section className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <Panel className="p-5">
            <SectionTitle eyebrow="setup" title="OAuth app" />
            <div className="mt-5 space-y-4">
              <div className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4">
                <p className="mono text-xs uppercase tracking-[0.18em] text-stone-500">callback url</p>
                <code className="mt-3 block overflow-x-auto rounded-[6px] border border-white/10 bg-black/35 px-3 py-2 text-sm text-stone-100">
                  {callbackUrl}
                </code>
              </div>

              <div className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-4">
                <p className="mono text-xs uppercase tracking-[0.18em] text-stone-500">.env</p>
                <pre className="mt-3 overflow-x-auto rounded-[6px] border border-white/10 bg-black/35 px-3 py-2 text-sm text-stone-100">
{`${clientIdKey}="..."
${clientSecretKey}="..."`}
                </pre>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  "Создай OAuth app",
                  "Вставь callback URL",
                  "Перезапусти next dev",
                ].map((item, index) => (
                  <div key={item} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                    <p className="mono text-xs text-stone-500">0{index + 1}</p>
                    <p className="mt-3 text-sm font-semibold text-white">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <div className="space-y-5">
            <Panel className="p-5">
              <SectionTitle eyebrow="connect" title="Кнопка" />
              <div className="mt-5 space-y-3">
                <Link
                  href={`/api/integrations/git/${provider}/start`}
                  className="focus-ring inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[7px] border border-white bg-stone-100 px-4 text-sm font-semibold text-black transition hover:bg-white"
                >
                  <GitBranch size={17} aria-hidden="true" />
                  Подключить {config.label}
                </Link>
                <a
                  href={oauthAppUrl(provider)}
                  className="focus-ring inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[7px] border border-white/10 bg-white/[0.025] px-4 text-sm font-semibold text-stone-100 transition hover:border-white/25"
                >
                  <ExternalLink size={17} aria-hidden="true" />
                  Создать OAuth app
                </a>
              </div>
            </Panel>

            {isGitVerse ? (
              <Panel className="p-5">
                <SectionTitle eyebrow="token" title="GitVerse token" />
                <div className="mt-5 space-y-3">
                  {session?.user?.id ? (
                    <GitVerseTokenForm />
                  ) : (
                    <Link
                      href="/auth"
                      className="focus-ring inline-flex min-h-10 w-full items-center justify-center rounded-[7px] border border-white bg-stone-100 px-4 text-sm font-semibold text-black transition hover:bg-white"
                    >
                      Войти и вставить token
                    </Link>
                  )}
                  <a
                    href={tokenGuideUrl(provider)}
                    className="focus-ring inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[7px] border border-white/10 bg-white/[0.025] px-4 text-sm font-semibold text-stone-100 transition hover:border-white/25"
                  >
                    <ExternalLink size={17} aria-hidden="true" />
                    Где создать token
                  </a>
                </div>
              </Panel>
            ) : null}

            <Panel className="p-5">
              <SectionTitle eyebrow="env" title="Состояние" />
              <div className="mt-5 space-y-3">
                {(missing.length > 0 ? missing : ["OAuth готов"]).map((item) => (
                  <div key={item} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                    <p className="mono text-xs text-stone-500">{item}</p>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
