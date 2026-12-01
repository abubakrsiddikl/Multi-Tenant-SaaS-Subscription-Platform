import { Types } from "mongoose";

export enum UserRole {
  PLATFORM_ADMIN = "PLATFORM_ADMIN",
  ORG_ADMIN = "ORG_ADMIN",
  ORG_MEMBER = "ORG_MEMBER",
}

export enum UserStatus {
  ACTIVE = "ACTIVE",
  INVITED = "INVITED",
  SUSPENDED = "SUSPENDED",
}

export enum OrganizationStatus {
  PENDING = "PENDING",
  ACTIVE = "ACTIVE",
  TRIAL = "TRIAL",
  SUSPENDED = "SUSPENDED",
  CANCELLED = "CANCELLED",
}

export enum BillingInterval {
  MONTHLY = "MONTHLY",
  YEARLY = "YEARLY",
}

export enum SubscriptionStatus {
  PENDING = "PENDING",
  ACTIVE = "ACTIVE",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED",
  EXPIRED = "EXPIRED",
}

export enum PaymentStatus {
  PENDING = "PENDING",
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
}

export enum TransactionStatus {
  PENDING = "PENDING",
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
  ROLLED_BACK = "ROLLED_BACK",
}

export enum TransactionType {
  SUBSCRIPTION_PAYMENT = "SUBSCRIPTION_PAYMENT",
  SUBSCRIPTION_UPGRADE = "SUBSCRIPTION_UPGRADE",
  SUBSCRIPTION_DOWNGRADE = "SUBSCRIPTION_DOWNGRADE",
  SUBSCRIPTION_REFUND = "SUBSCRIPTION_REFUND",
}

export enum InvitationStatus {
  PENDING = "PENDING",
  ACCEPTED = "ACCEPTED",
  EXPIRED = "EXPIRED",
  REVOKED = "REVOKED",
}

export enum WebhookStatus {
  RECEIVED = "RECEIVED",
  PROCESSED = "PROCESSED",
  FAILED = "FAILED",
}

export type ObjectId = Types.ObjectId;