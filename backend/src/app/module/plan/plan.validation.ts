import { z } from "zod";
import { BillingInterval } from "../common/common.interface";

const planFields = {
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).max(60),
  description: z.string().trim().max(500).optional(),
  priceInMinor: z.number().int().min(0),
  currency: z.string().length(3).transform((value) => value.toUpperCase()),
  billingInterval: z.nativeEnum(BillingInterval),
  intervalCount: z.number().int().min(1).max(36).default(1),
  features: z.array(z.string().trim().min(1).max(120)).max(50).default([]),
  limits: z.object({ members: z.number().int().min(1).optional() }).optional(),
  stripePriceId: z.string().trim().optional(),
  isActive: z.boolean().default(true),
};

export const createPlanZodSchema = z.object(planFields).strict();
export const updatePlanZodSchema = z.object(planFields).partial().strict();