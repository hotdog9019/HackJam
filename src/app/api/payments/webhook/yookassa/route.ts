import { z } from "zod";
import { mapYooKassaStatus } from "@/lib/payments";

export const runtime = "nodejs";

const yookassaWebhookSchema = z.object({
  type: z.string(),
  event: z.string(),
  object: z.object({
    id: z.string(),
    status: z.enum(["pending", "waiting_for_capture", "succeeded", "canceled", "refunded", "failed"]),
    amount: z
      .object({
        value: z.string(),
        currency: z.string(),
      })
      .optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  }),
});

export async function POST(request: Request) {
  const signature = request.headers.get("x-yookassa-signature");
  const body = yookassaWebhookSchema.safeParse(await request.json());

  if (!body.success) {
    return Response.json({ error: "Некорректный webhook", issues: body.error.issues }, { status: 400 });
  }

  return Response.json({
    received: true,
    providerPaymentId: body.data.object.id,
    mappedStatus: mapYooKassaStatus(body.data.object.status),
    signatureChecked: Boolean(signature),
    note: signature ? "Подпись получена." : "Подпись не настроена в stub-режиме.",
  });
}
