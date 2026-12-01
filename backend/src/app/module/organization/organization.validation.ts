import { z } from "zod";
import { OrganizationStatus, UserRole } from "../common/common.interface";

const organizationProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  contactEmail: z.string().trim().email().max(254),
  contactPhone: z.string().trim().max(30).optional(),
  billingEmail: z.string().trim().email().max(254),
  address: z.string().trim().max(300).optional(),
});

export const createOrganizationZodSchema = organizationProfileSchema.extend({
  adminName: z.string().trim().min(2).max(100),
  adminEmail: z.string().trim().email().max(254),
  adminPassword: z.string().min(12).max(128),
  planId: z.string().regex(/^[0-9a-fA-F]{24}$/),
});

export const updateOrganizationZodSchema = organizationProfileSchema
  .partial()
  .strict();

export const updateOrganizationStatusZodSchema = z
  .object({ status: z.nativeEnum(OrganizationStatus) })
  .strict();

export const updateOrganizationMemberRoleZodSchema = z
  .object({ role: z.enum([UserRole.ORG_ADMIN, UserRole.ORG_MEMBER]) })
  .strict();