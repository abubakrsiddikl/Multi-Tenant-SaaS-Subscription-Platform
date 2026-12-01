import { Schema, model } from "mongoose";
import { IOrganization } from "./organization.interface";
import { OrganizationStatus } from "../common/common.interface";

const organizationSchema = new Schema<IOrganization>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    contactPhone: {
      type: String,
      trim: true,
    },
    billingEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(OrganizationStatus),
      default: OrganizationStatus.PENDING,
    },
  },
  {
    timestamps: true,
  }
);

organizationSchema.index({ status: 1, createdAt: -1 });

export const Organization = model<IOrganization>(
  "Organization",
  organizationSchema
);