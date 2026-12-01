import { z } from "zod";

export const startSubscriptionZodSchema = z
  .object({ planId: z.string().regex(/^[0-9a-fA-F]{24}$/) })
  .strict();

export const subscriptionIdParamsZodSchema = z
  .object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/) })
  .strict();