import { model, Schema } from "mongoose";
import {
  InvitationStatus,
  UserRole,
} from "../common/common.interface";
import { IInvitation } from "./invitation.interface";

const invitationSchema = new Schema<IInvitation>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: {
      type: String,
      enum: [UserRole.ORG_ADMIN, UserRole.ORG_MEMBER],
      required: true,
    },
    invitedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    tokenHash: { type: String, required: true, select: false },
    status: {
      type: String,
      enum: Object.values(InvitationStatus),
      default: InvitationStatus.PENDING,
      required: true,
    },
    expiresAt: { type: Date, required: true },
    acceptedAt: Date,
  },
  { timestamps: true },
);

invitationSchema.index({ organizationId: 1, email: 1, status: 1 });
invitationSchema.index({ tokenHash: 1 }, { unique: true });

export const Invitation = model<IInvitation>(
  "Invitation",
  invitationSchema,
);