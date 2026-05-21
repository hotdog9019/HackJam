import { z } from "zod";

export const gameRuntimeRequestSchema = z.object({
  projectId: z.string().min(3),
  source: z.enum(["hackjam.yml", "Dockerfile"]),
  port: z.number().int().min(1024).max(65535).default(3000),
  cpuLimitMillicores: z.number().int().min(100).max(2000).default(500),
  memoryLimitMb: z.number().int().min(128).max(2048).default(512),
  ttlHours: z.number().int().min(1).max(168).default(72),
});

export type GameRuntimeRequest = z.infer<typeof gameRuntimeRequestSchema>;

export function buildRuntimeNamespace(projectId: string) {
  return `hackjam-${projectId.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 48)}`;
}
