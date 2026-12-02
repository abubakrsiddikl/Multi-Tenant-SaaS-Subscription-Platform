import { model, Schema } from "mongoose";
import { SubscriptionStatus } from "../common/common.interface";
import { ISubscription } from "./subscription.interface";

const subscriptionSchema = new Schema<ISubscription>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    status: {
      type: String,
      enum: Object.values(SubscriptionStatus),
      default: SubscriptionStatus.PENDING,
      required: true,
    },
    isCurrent: { type: Boolean, default: true },
    stripeCustomerId: { type: String, trim: true },
    stripeSubscriptionId: { type: String, trim: true },
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    trialEndsAt: Date,
    canceledAt: Date,
    cancelAtPeriodEnd: { type: Boolean, default: false },
  },
  { timestamps: true },
);

subscriptionSchema.index({ organizationId: 1, createdAt: -1 });
subscriptionSchema.index({ organizationId: 1, status: 1, isCurrent: 1 });
subscriptionSchema.index(
  { organizationId: 1 },
  { unique: true, partialFilterExpression: { isCurrent: true } },
);
subscriptionSchema.index(
  { stripeSubscriptionId: 1 },
  { unique: true, sparse: true },
);

export const Subscription = model<ISubscription>(
  "Subscription",
  subscriptionSchema,
);