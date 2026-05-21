import Link from "next/link";
import { MessageCircle, Pin, ThumbsUp } from "lucide-react";
import { createWallCommentForm, createWallPostForm, pinWallPostForm, toggleWallLikeForm } from "@/app/wall-form-actions";
import { Badge, Panel } from "@/components/ui";
import type { WallPostView } from "@/lib/wall-data";

export function WallFeed({
  eventSlug,
  posts,
  canPost,
  canPin,
  persisted,
}: {
  eventSlug: string;
  posts: WallPostView[];
  canPost: boolean;
  canPin: boolean;
  persisted: boolean;
}) {
  return (
    <div className="space-y-4">
      <Panel className="p-5">
        {canPost && persisted ? (
          <form action={createWallPostForm} className="space-y-3">
            <input type="hidden" name="eventSlug" value={eventSlug} />
            <textarea
              name="body"
              rows={4}
              placeholder="Что у команды нового?"
              className="focus-ring w-full resize-none rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-3 text-sm text-white placeholder:text-stone-500 focus-visible:border-white/25"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-xs text-stone-500">VK-style wall / event feed</p>
              <button className="focus-ring rounded-[7px] border border-white bg-stone-100 px-4 py-2 text-sm font-semibold text-black">
                Опубликовать
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-400">
              {persisted ? "Войдите, чтобы писать на стене." : "Стена сейчас в demo-режиме. Запустите seed, чтобы писать посты."}
            </p>
            <Link href="/auth" className="focus-ring rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-200 transition hover:border-white/25">
              Войти
            </Link>
          </div>
        )}
      </Panel>

      {posts.map((post) => (
        <Panel key={post.id} className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-white">{post.authorName}</p>
                <span className="mono text-xs text-stone-500">@{post.authorHandle}</span>
                {post.pinned ? <Badge tone="orange">закреп</Badge> : null}
              </div>
              <p className="mono mt-1 text-xs text-stone-500">{new Date(post.createdAt).toLocaleString("ru-RU")}</p>
            </div>
            {canPin && persisted ? (
              <form action={pinWallPostForm}>
                <input type="hidden" name="threadId" value={post.id} />
                <button className="focus-ring rounded-[7px] border border-white/10 p-2 text-stone-300 transition hover:border-white/25" title="Закрепить">
                  <Pin size={16} aria-hidden="true" />
                </button>
              </form>
            ) : null}
          </div>

          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-stone-200">{post.body}</p>

          <div className="mt-5 flex flex-wrap gap-3 border-t border-white/[0.07] pt-4">
            <form action={toggleWallLikeForm}>
              <input type="hidden" name="threadId" value={post.id} />
              <button
                disabled={!canPost || !persisted}
                className="focus-ring inline-flex items-center gap-2 rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-300 transition hover:border-white/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ThumbsUp size={16} aria-hidden="true" />
                {post.likedByMe ? "лайк есть" : "лайк"} · {post.likesCount}
              </button>
            </form>
            <span className="inline-flex items-center gap-2 rounded-[7px] border border-white/10 px-3 py-2 text-sm text-stone-400">
              <MessageCircle size={16} aria-hidden="true" />
              комменты · {post.comments.length}
            </span>
          </div>

          {post.comments.length > 0 ? (
            <div className="mt-4 space-y-2">
              {post.comments.map((comment) => (
                <div key={comment.id} className="rounded-[7px] border border-white/[0.07] bg-white/[0.025] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">{comment.authorName}</p>
                    <span className="mono text-xs text-stone-500">@{comment.authorHandle}</span>
                  </div>
                  <p className="mt-2 text-sm text-stone-300">{comment.body}</p>
                </div>
              ))}
            </div>
          ) : null}

          {canPost && persisted ? (
            <form action={createWallCommentForm} className="mt-4 flex gap-2">
              <input type="hidden" name="threadId" value={post.id} />
              <input
                name="body"
                placeholder="Написать комментарий"
                className="focus-ring min-w-0 flex-1 rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2 text-sm text-white placeholder:text-stone-500 focus-visible:border-white/25"
              />
              <button className="focus-ring rounded-[7px] border border-white/12 px-3 py-2 text-sm font-semibold text-white transition hover:border-white/25">
                Отправить
              </button>
            </form>
          ) : null}
        </Panel>
      ))}
    </div>
  );
}
