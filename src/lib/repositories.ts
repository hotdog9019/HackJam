export type GitProvider = "github" | "gitlab" | "gitverse";

export type ParsedRepo = {
  provider: GitProvider;
  owner: string;
  repo: string;
  normalizedUrl: string;
};

const providerHosts: Record<string, GitProvider> = {
  "github.com": "github",
  "gitlab.com": "gitlab",
  "gitverse.ru": "gitverse",
};

function trimGitSuffix(value: string) {
  return value.replace(/\.git$/i, "");
}

export function parseGitRepoUrl(rawUrl: string): ParsedRepo | null {
  const value = rawUrl.trim();
  const sshMatch = value.match(/^git@([^:]+):([^/]+)\/(.+?)(?:\.git)?$/i);

  if (sshMatch) {
    const host = sshMatch[1].toLowerCase();
    const provider = providerHosts[host];
    if (!provider) return null;

    const owner = sshMatch[2];
    const repo = trimGitSuffix(sshMatch[3]);
    return {
      provider,
      owner,
      repo,
      normalizedUrl: `https://${host}/${owner}/${repo}`,
    };
  }

  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const provider = providerHosts[host];
    const [owner, repoPart] = url.pathname.split("/").filter(Boolean);

    if (!provider || !owner || !repoPart) {
      return null;
    }

    const repo = trimGitSuffix(repoPart);
    return {
      provider,
      owner,
      repo,
      normalizedUrl: `https://${host}/${owner}/${repo}`,
    };
  } catch {
    return null;
  }
}

export function getRepoVerificationFile(owner: string, repo: string) {
  return `${owner}/${repo}/.hackjam/verify.json`;
}
