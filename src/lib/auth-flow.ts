import crypto from "node:crypto";
import { z } from "zod";

export const handleSchema = z
  .string()
  .trim()
  .min(3, "Handle должен быть от 3 символов.")
  .max(32, "Handle должен быть до 32 символов.")
  .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/i, "Handle: латиница, цифры и дефис, без дефиса по краям.")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Пароль должен быть не короче 8 символов.")
  .regex(/[A-ZА-Я]/, "Добавь хотя бы одну заглавную букву.")
  .regex(/[a-zа-я]/, "Добавь хотя бы одну строчную букву.")
  .regex(/[0-9]/, "Добавь хотя бы одну цифру.");

export const registerUserSchema = z.object({
  name: z.string().trim().min(2, "Имя слишком короткое.").max(80, "Имя слишком длинное."),
  handle: handleSchema,
  email: z.string().trim().email("Некорректный email.").transform((value) => value.toLowerCase()),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1),
});

export const magicRequestSchema = z.object({
  email: z.string().trim().email("Некорректный email.").transform((value) => value.toLowerCase()),
});

export function createRawMagicToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashMagicToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function getMagicTokenExpiry(now = new Date()) {
  return new Date(now.getTime() + 15 * 60 * 1000);
}

export function getBaseUrl() {
  return process.env.NEXTAUTH_URL ?? process.env.VERCEL_URL ?? "http://127.0.0.1:3000";
}

export function buildMagicLoginUrl(rawToken: string) {
  return `${getBaseUrl().replace(/\/$/, "")}/auth/magic?token=${encodeURIComponent(rawToken)}`;
}

export function formatZodErrors(error: z.ZodError) {
  return error.issues.map((issue) => issue.message).join(" ");
}
