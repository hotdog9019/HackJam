export type PaymentProviderStatus =
  | "pending"
  | "waiting_for_capture"
  | "succeeded"
  | "canceled"
  | "refunded"
  | "failed";

export type PaymentStatus =
  | "CREATED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "CANCELED"
  | "REFUNDED"
  | "FAILED";

export function getRegistrationStatusForFee(amountKopecks: number) {
  return amountKopecks > 0 ? "AWAITING_PAYMENT" : "PENDING";
}

export function mapYooKassaStatus(status: PaymentProviderStatus): PaymentStatus {
  switch (status) {
    case "succeeded":
      return "PAID";
    case "canceled":
      return "CANCELED";
    case "refunded":
      return "REFUNDED";
    case "failed":
      return "FAILED";
    case "waiting_for_capture":
    case "pending":
    default:
      return "AWAITING_PAYMENT";
  }
}
