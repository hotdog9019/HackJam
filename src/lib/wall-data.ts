import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { forumThreads, getEvent } from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";

export type WallPostView = {
  id: string;
  title: string;
  body: string;
  authorName: string;
  authorHandle: string;
  createdAt: string;
  pinned: boolean;
  likesCount: number;
  likedByMe: boolean;
  comments: {
    id: string;
    body: string;
    authorName: string;
    authorHandle: string;
    createdAt: string;
  }[];
};

export async function getEventWall(slug: string) {
  const session = await getServerSession(authOptions);

  try {
    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        threads: {
          orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
          include: {
            author: { include: { profile: true } },
            reactions: { where: { userId: session?.user?.id ?? "__anonymous__" } },
            comments: {
              orderBy: { createdAt: "asc" },
              include: { author: { include: { profile: true } } },
            },
          },
        },
      },
    });

    if (event) {
      return {
        event: {
          slug: event.slug,
          title: event.title,
          tagline: event.tagline,
        },
        session,
        persisted: true,
        posts: event.threads.map((thread): WallPostView => ({
          id: thread.id,
          title: thread.title,
          body: thread.body || thread.title,
          authorName: thread.author.name ?? thread.author.profile?.handle ?? "Участник",
          authorHandle: thread.author.profile?.handle ?? "user",
          createdAt: thread.createdAt.toISOString(),
          pinned: thread.pinned,
          likesCount: thread.likesCount,
          likedByMe: thread.reactions.length > 0,
          comments: thread.comments.map((comment) => ({
            id: comment.id,
            body: comment.body,
            authorName: comment.author.name ?? comment.author.profile?.handle ?? "Участник",
            authorHandle: comment.author.profile?.handle ?? "user",
            createdAt: comment.createdAt.toISOString(),
          })),
        })),
      };
    }
  } catch {
    // Local dev can render demo wall before Postgres/migrations are up.
  }

  const demoEvent = getEvent(slug);
  return {
    event: {
      slug,
      title: demoEvent?.title ?? "HackJam",
      tagline: demoEvent?.tagline ?? "Стена события",
    },
    session,
    persisted: false,
    posts: forumThreads.map((thread, index): WallPostView => ({
      id: `demo-${index}`,
      title: thread.title,
      body: thread.body,
      authorName: thread.author,
      authorHandle: thread.handle,
      createdAt: new Date(Date.now() - index * 60 * 60 * 1000).toISOString(),
      pinned: index === 0,
      likesCount: thread.likes,
      likedByMe: false,
      comments: thread.comments.map((comment, commentIndex) => ({
        id: `demo-${index}-${commentIndex}`,
        body: comment,
        authorName: commentIndex % 2 === 0 ? "Алиса" : "Денис",
        authorHandle: commentIndex % 2 === 0 ? "alisa-dev" : "denis-ml",
        createdAt: new Date(Date.now() - commentIndex * 20 * 60 * 1000).toISOString(),
      })),
    })),
  };
}
