import { describe, expect, it } from "vitest";
import { buildRuntimeNamespace, gameRuntimeRequestSchema } from "@/lib/runtime-contract";

describe("runtime contract", () => {
  it("applies secure defaults", () => {
    const parsed = gameRuntimeRequestSchema.parse({
      projectId: "Trust Loop",
      source: "Dockerfile",
    });

    expect(parsed.port).toBe(3000);
    expect(parsed.cpuLimitMillicores).toBe(500);
    expect(parsed.memoryLimitMb).toBe(512);
  });

  it("builds a Kubernetes-safe namespace", () => {
    expect(buildRuntimeNamespace("Trust Loop!")).toBe("hackjam-trust-loop-");
  });
});
