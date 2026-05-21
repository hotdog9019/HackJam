"use server";

import { createWallComment, createWallPost, pinWallPost, toggleWallLike } from "@/app/actions";

export async function createWallPostForm(formData: FormData) {
  await createWallPost(null, formData);
}

export async function createWallCommentForm(formData: FormData) {
  await createWallComment(null, formData);
}

export async function toggleWallLikeForm(formData: FormData) {
  await toggleWallLike(null, formData);
}

export async function pinWallPostForm(formData: FormData) {
  await pinWallPost(null, formData);
}
