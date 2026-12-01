import { model, Schema } from "mongoose";
import { IUser } from "./user.interface";
import { UserRole, UserStatus } from "../common/common.interface";

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      required: true,
      default: UserRole.ORG_MEMBER,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: function () {
        return this.role !== UserRole.PLATFORM_ADMIN;
      },
      index: true,
    },
    phone: String,
    picture: String,
    auths: [
      {
        provider: { type: String, required: true },
        providerId: { type: String, required: true },
      },
    ],
    isVerified: {
      type: Boolean,
      default: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: Object.values(UserStatus),
      default: UserStatus.ACTIVE,
    },
    passwordChangedAt: Date,
    lastLoginAt: Date,
  },
  {
    timestamps: true,
  }
);

userSchema.index({ organizationId: 1, email: 1 });

export const User = model<IUser>("User", userSchema);