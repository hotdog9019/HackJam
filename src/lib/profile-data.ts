import { getPerson, projects as demoProjects, type DemoPerson } from "@/lib/demo-data";
import type { UserRole } from "@/lib/domain";
import { prisma } from "@/lib/prisma";

export type ProfileLink = {
  label: string;
  href: string;
};

export type ProfileProject = {
  slug: string;
  title: string;
  eventTitle: string;
  score: number;
  track?: string | null;
};

export type ProfileGitAccount = {
  provider: string;
  login?: string | null;
  status: "connected" | "expired";
  updatedAt: Date;
};

export type ProfileView = {
  persisted: boolean;
  id?: string;
  userId?: string;
  handle: string;
  name: string;
  role: UserRole;
  headline: string;
  bio: string;
  city?: string | null;
  reputation: number;
  skills: string[];
  availability: string;
  badges: string[];
  links: ProfileLink[];
  projects: ProfileProject[];
  gitAccounts: ProfileGitAccount[];
  isOwner: boolean;
};

function readText(value: unknown) {
  return typeof value === "string" ? value : "";
}

function normalizeLinks(value: unknown): ProfileLink[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [];
  }

  const labels: Record<string, string> = {
    github: "GitHub",
    gitlab: "GitLab",
    linkedin: "LinkedIn",
    website: "Website",
  };

  return Object.entries(value as Record<string, unknown>)
    .map(([key, href]) => ({
      label: labels[key] ?? key,
      href: readText(href),
    }))
    .filter((link) => link.href);
}

function fromDemo(person: DemoPerson, isOwner: boolean): ProfileView {
  return {
    persisted: false,
    handle: person.handle,
    name: person.name,
    role: person.role,
    headline: person.headline,
    bio: "",
    city: null,
    reputation: person.reputation,
    skills: person.skills,
    availability: person.availability,
    badges: ["demo", "starter"],
    links: person.links,
    projects: demoProjects.slice(0, 5).map((project) => ({
      slug: project.slug,
      title: project.title,
      eventTitle: project.eventSlug,
      score: project.score,
      track: project.tags[0],
    })),
    gitAccounts: [],
    isOwner,
  };
}

export async function getProfileView(handle: string, viewerUserId?: string | null): Promise<ProfileView | null> {
  try {
    const profile = await prisma.profile.findUnique({
      where: { handle },
      include: {
        user: {
          include: {
            integrationAccounts: {
              where: { kind: "GIT" },
              orderBy: { updatedAt: "desc" },
            },
          },
        },
      },
    });

    if (!profile) {
      const demo = getPerson(handle);
      return demo ? fromDemo(demo, false) : null;
    }

    const portfolio = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: profile.userId },
          { team: { members: { some: { userId: profile.userId, status: "ACTIVE" } } } },
          { team: { captainId: profile.userId } },
        ],
      },
      include: {
        event: { select: { title: true } },
      },
      orderBy: [{ submittedAt: "desc" }, { updatedAt: "desc" }],
      take: 12,
    });

    return {
      persisted: true,
      id: profile.id,
      userId: profile.userId,
      handle: profile.handle,
      name: profile.user.name ?? profile.handle,
      role: profile.user.role,
      headline: profile.headline,
      bio: profile.bio,
      city: profile.city,
      reputation: profile.reputation,
      skills: profile.skills,
      availability: profile.availability,
      badges: profile.badges,
      links: normalizeLinks(profile.links),
      projects: portfolio.map((project) => ({
        slug: project.slug,
        title: project.title,
        eventTitle: project.event.title,
        score: project.score,
        track: project.track,
      })),
      gitAccounts: profile.user.integrationAccounts.map((account) => {
        const metadata = account.metadata && typeof account.metadata === "object" ? account.metadata as Record<string, unknown> : {};
        const expiresAt = readText(metadata.expiresAt);
        const expired = expiresAt ? new Date(expiresAt).getTime() < Date.now() : false;

        return {
          provider: account.provider,
          login: readText(metadata.login) || null,
          status: expired ? "expired" : "connected",
          updatedAt: account.updatedAt,
        };
      }),
      isOwner: viewerUserId === profile.userId,
    };
  } catch {
    const demo = getPerson(handle);
    return demo ? fromDemo(demo, false) : null;
  }
}
