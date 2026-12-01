import { z } from "zod";
import { PaymentStatus } from "../common/common.interface";

export const paymentListQueryZodSchema = z
  .object({ status: z.nativeEnum(PaymentStatus).optional() })
  .strict();

export const stripeWebhookEventZodSchema = z
  .object({
    id: z.string().min(1),
    type: z.string().min(1),
    data: z.record(z.unknown()),
  })
  .passthrough();