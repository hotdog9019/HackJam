"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, GitBranch, LockKeyhole, RefreshCw, Search } from "lucide-react";
import { SelectListbox } from "@/components/form/select-listbox";
import { Badge } from "@/components/ui";
import type { GitOAuthProvider, GitRepository } from "@/lib/git-oauth";

type ConnectedAccount = {
  provider: GitOAuthProvider;
  label: string;
  login?: string | null;
};

type ProviderLink = {
  provider: GitOAuthProvider;
  label: string;
  href: string;
  status: "connect" | "setup" | "connected";
};

const inputClass = "focus-ring w-full rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2.5 text-sm text-white placeholder:text-stone-500";

function RepoListbox({
  repos,
  selectedUrl,
  loading,
  onSelect,
}: {
  repos: GitRepository[];
  selectedUrl: string;
  loading: boolean;
  onSelect: (url: string) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectedRepo = repos.find((repo) => repo.url === selectedUrl);
  const filteredRepos = repos.filter((repo) => {
    const haystack = `${repo.fullName} ${repo.defaultBranch ?? ""}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <span className="mb-2 block text-sm text-stone-300">Repository</span>
      <button
        type="button"
        className="focus-ring flex min-h-11 w-full items-center justify-between gap-3 rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2.5 text-left text-sm text-white transition hover:border-white/22 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={repos.length === 0 || loading}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="min-w-0">
          <span className="block truncate">{selectedRepo?.fullName ?? "manual URL"}</span>
          {selectedRepo ? (
            <span className="mono mt-1 block truncate text-xs text-stone-500">
              {selectedRepo.defaultBranch ?? "default branch"}{selectedRepo.private ? " / private" : ""}
            </span>
          ) : null}
        </span>
        <ChevronDown size={17} className="shrink-0 text-stone-400" aria-hidden="true" />
      </button>

      {open ? (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-[8px] border border-white/12 bg-[#0b0b0a] shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
          <div className="border-b border-white/[0.07] p-3">
            <div className="flex items-center gap-2 rounded-[7px] border border-white/10 bg-white/[0.025] px-3 py-2">
              <Search size={15} className="text-stone-500" aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-stone-600"
                placeholder="filter repositories"
                autoFocus
              />
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto p-2">
            {filteredRepos.length === 0 ? (
              <div className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3 text-sm text-stone-400">
                Репозитории не найдены.
              </div>
            ) : (
              filteredRepos.map((repo) => {
                const selected = repo.url === selectedUrl;
                return (
                  <button
                    key={repo.id}
                    type="button"
                    className="focus-ring flex w-full items-start justify-between gap-3 rounded-[7px] px-3 py-3 text-left transition hover:bg-white/[0.05]"
                    onClick={() => {
                      onSelect(repo.url);
                      setOpen(false);
                    }}
                  >
                    <span className="min-w-0">
                      <span className="flex min-w-0 items-center gap-2">
                        <GitBranch size={15} className="shrink-0 text-stone-400" aria-hidden="true" />
                        <span className="truncate text-sm font-semibold text-white">{repo.fullName}</span>
                        {repo.private ? <LockKeyhole size={14} className="shrink-0 text-stone-500" aria-hidden="true" /> : null}
                      </span>
                      <span className="mono mt-1 block truncate text-xs text-stone-500">
                        {repo.defaultBranch ?? "default"}{repo.updatedAt ? ` / ${new Date(repo.updatedAt).toLocaleDateString("ru-RU")}` : ""}
                      </span>
                    </span>
                    {selected ? <Check size={16} className="shrink-0 text-stone-100" aria-hidden="true" /> : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function RepoPicker({
  accounts,
  providerLinks,
}: {
  accounts: ConnectedAccount[];
  providerLinks: ProviderLink[];
}) {
  const [provider, setProvider] = useState<GitOAuthProvider | "">(() => accounts[0]?.provider ?? "");
  const [repos, setRepos] = useState<GitRepository[]>([]);
  const [selectedUrl, setSelectedUrl] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [status, setStatus] = useState(accounts.length > 0 ? "Загружаю репозитории..." : "Подключи Git или вставь ссылку вручную.");
  const [loading, setLoading] = useState(accounts.length > 0);

  const repoUrl = manualUrl.trim() || selectedUrl;
  const selectedRepo = useMemo(() => repos.find((repo) => repo.url === selectedUrl), [repos, selectedUrl]);

  useEffect(() => {
    if (!provider) {
      return;
    }

    let cancelled = false;

    fetch(`/api/integrations/git/${provider}/repos`)
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error ?? "Не удалось загрузить репозитории.");
        }
        return payload.repos as GitRepository[];
      })
      .then((nextRepos) => {
        if (cancelled) return;
        setRepos(nextRepos);
        setSelectedUrl(nextRepos[0]?.url ?? "");
        setStatus(nextRepos.length > 0 ? `${nextRepos.length} репозиториев найдено.` : "Репозитории не найдены.");
      })
      .catch((error) => {
        if (cancelled) return;
        setRepos([]);
        setSelectedUrl("");
        setStatus(error instanceof Error ? error.message : "Ошибка Git API.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [provider]);

  return (
    <div className="space-y-4">
      <input type="hidden" name="repoUrl" value={repoUrl} />

      <div className="grid gap-3 md:grid-cols-[220px_1fr]">
        <SelectListbox
          label="Git provider"
          value={provider}
          disabled={accounts.length === 0}
          placeholder="no connected git"
          options={
            accounts.length === 0
              ? [{ value: "", label: "no connected git" }]
              : accounts.map((account) => ({
                  value: account.provider,
                  label: `${account.label}${account.login ? ` / ${account.login}` : ""}`,
                }))
          }
          onValueChange={(nextProvider) => {
              setProvider(nextProvider as GitOAuthProvider);
              setManualUrl("");
              setLoading(true);
              setStatus("Загружаю репозитории...");
          }}
        />

        <RepoListbox
          repos={repos}
          selectedUrl={selectedUrl}
          loading={loading}
          onSelect={(url) => {
            setSelectedUrl(url);
            setManualUrl("");
          }}
        />
      </div>

      <label className="block">
        <span className="mb-2 block text-sm text-stone-300">Manual repo URL</span>
        <input
          className={inputClass}
          value={manualUrl}
          onChange={(event) => setManualUrl(event.target.value)}
          placeholder="https://github.com/team/project"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-[7px] border border-white/10 bg-white/[0.025] px-3 py-2 text-sm text-stone-300">
          {loading ? <RefreshCw className="animate-spin" size={15} aria-hidden="true" /> : <GitBranch size={15} aria-hidden="true" />}
          {status}
        </span>
        {selectedRepo ? <Badge tone="neutral">{selectedRepo.defaultBranch ?? "default branch"}</Badge> : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {providerLinks.map((item) => (
          <a
            key={item.provider}
            href={item.href}
            className="focus-ring inline-flex items-center gap-2 rounded-[7px] border border-white/10 bg-white/[0.025] px-3 py-2 text-sm text-stone-200 transition hover:border-white/24"
          >
            <GitBranch size={15} aria-hidden="true" />
            {item.label}
            <Badge tone="neutral">{item.status}</Badge>
          </a>
        ))}
      </div>
    </div>
  );
}
