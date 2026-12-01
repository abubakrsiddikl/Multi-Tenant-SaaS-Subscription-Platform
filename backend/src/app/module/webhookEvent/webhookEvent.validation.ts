import { z } from "zod";

export const stripeWebhookEventZodSchema = z
  .object({
    id: z.string().min(1),
    type: z.string().min(1),
    data: z.record(z.unknown()),
  })
  .passthrough();