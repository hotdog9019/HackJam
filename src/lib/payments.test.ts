import { describe, expect, it } from "vitest";
import { getRegistrationStatusForFee, mapYooKassaStatus } from "@/lib/payments";

describe("payments", () => {
  it("blocks paid registration before payment", () => {
    expect(getRegistrationStatusForFee(100_000)).toBe("AWAITING_PAYMENT");
    expect(getRegistrationStatusForFee(0)).toBe("PENDING");
  });

  it("maps YooKassa statuses", () => {
    expect(mapYooKassaStatus("succeeded")).toBe("PAID");
    expect(mapYooKassaStatus("canceled")).toBe("CANCELED");
    expect(mapYooKassaStatus("pending")).toBe("AWAITING_PAYMENT");
  });
});
