import { z } from "zod";
import { UserRole } from "../common/common.interface";

export const createInvitationZodSchema = z
  .object({
    email: z.string().trim().email().max(254),
    role: z.enum([UserRole.ORG_ADMIN, UserRole.ORG_MEMBER]),
  })
  .strict();

export const acceptInvitationZodSchema = z
  .object({
    token: z.string().min(32).max(256),
    name: z.string().trim().min(2).max(50),
    password: z.string().min(6).max(128),
  })
  .strict();