import { ObjectId, SubscriptionStatus } from "../common/common.interface";

export interface ISubscription {
  organizationId: ObjectId;
  planId: ObjectId;
  status: SubscriptionStatus;
  isCurrent: boolean;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  trialEndsAt?: Date;
  canceledAt?: Date;
  cancelAtPeriodEnd?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}