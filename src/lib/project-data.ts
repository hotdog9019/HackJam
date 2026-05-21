import { getEvent, getProject } from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";

export type ProjectDetail = {
  persisted: boolean;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  status: string;
  runtime: string;
  score: number;
  likes: number;
  repoUrl?: string | null;
  demoUrl?: string | null;
  eventTitle?: string | null;
  tags: string[];
  stack: string[];
  teamName: string;
  teamMembers: string[];
  artifacts: { label: string; value: string }[];
  changelog: string[];
};

export async function getProjectDetail(slug: string): Promise<ProjectDetail | null> {
  try {
    const project = await prisma.project.findFirst({
      where: { slug },
      include: {
        event: { select: { title: true } },
        team: {
          include: {
            members: {
              where: { status: "ACTIVE" },
              include: { user: { include: { profile: true } } },
            },
          },
        },
        owner: { include: { profile: true } },
        submissions: {
          orderBy: { version: "desc" },
          take: 1,
          include: {
            repoLinks: true,
            assets: true,
            runtime: true,
          },
        },
        runtime: true,
      },
    });

    if (!project) {
      const demoProject = getProject(slug);
      if (!demoProject) return null;
      const event = getEvent(demoProject.eventSlug);
      return {
        persisted: false,
        slug: demoProject.slug,
        title: demoProject.title,
        tagline: demoProject.tagline,
        description: demoProject.tagline,
        status: demoProject.status,
        runtime: demoProject.runtime,
        score: demoProject.score,
        likes: demoProject.likes,
        repoUrl: demoProject.repoUrl,
        demoUrl: demoProject.demoUrl,
        eventTitle: event?.title ?? demoProject.eventSlug,
        tags: demoProject.tags,
        stack: demoProject.stack,
        teamName: demoProject.team,
        teamMembers: demoProject.teamMembers,
        artifacts: demoProject.artifacts,
        changelog: demoProject.changelog,
      };
    }

    const latestSubmission = project.submissions[0];
    const repoLink = latestSubmission?.repoLinks[0];
    const teamMembers = project.team?.members.map((member) => member.user.name ?? member.user.profile?.handle ?? "Участник") ?? [];

    return {
      persisted: true,
      slug: project.slug,
      title: project.title,
      tagline: project.tagline,
      description: project.description,
      status: latestSubmission?.status ?? "DRAFT",
      runtime: project.runtime?.status ?? latestSubmission?.runtime?.status ?? "REQUESTED",
      score: project.score,
      likes: project.likes,
      repoUrl: project.repoUrl,
      demoUrl: project.demoUrl,
      eventTitle: project.event.title,
      tags: [project.track, repoLink?.provider, latestSubmission?.status].filter((item): item is string => Boolean(item)),
      stack: [repoLink?.provider ?? "git", project.track ?? "general"],
      teamName: project.team?.name ?? project.owner?.profile?.handle ?? "solo",
      teamMembers: teamMembers.length > 0 ? teamMembers : [project.owner?.name ?? project.owner?.profile?.handle ?? "solo"],
      artifacts: [
        repoLink ? { label: "repo", value: repoLink.verified ? "verified" : repoLink.verifyMethod ?? "pending" } : null,
        latestSubmission ? { label: "submission", value: `v${latestSubmission.version} / ${latestSubmission.status}` } : null,
        ...((latestSubmission?.assets ?? []).slice(0, 3).map((asset) => ({ label: asset.kind.toLowerCase(), value: asset.fileName }))),
      ].filter((item): item is { label: string; value: string } => Boolean(item)),
      changelog: [
        latestSubmission ? `v${latestSubmission.version}: ${latestSubmission.notes ?? "проект отправлен"}` : "v0: черновик",
        repoLink ? `repo: ${repoLink.url}` : "repo: не указан",
      ],
    };
  } catch {
    const demoProject = getProject(slug);
    if (!demoProject) return null;
    const event = getEvent(demoProject.eventSlug);
    return {
      persisted: false,
      slug: demoProject.slug,
      title: demoProject.title,
      tagline: demoProject.tagline,
      description: demoProject.tagline,
      status: demoProject.status,
      runtime: demoProject.runtime,
      score: demoProject.score,
      likes: demoProject.likes,
      repoUrl: demoProject.repoUrl,
      demoUrl: demoProject.demoUrl,
      eventTitle: event?.title ?? demoProject.eventSlug,
      tags: demoProject.tags,
      stack: demoProject.stack,
      teamName: demoProject.team,
      teamMembers: demoProject.teamMembers,
      artifacts: demoProject.artifacts,
      changelog: demoProject.changelog,
    };
  }
}
