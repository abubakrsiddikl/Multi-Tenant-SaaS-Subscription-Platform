import type { TRole, IUser } from "@/types/auth.type";

export type OrganizationStatus =
  | "PENDING"
  | "ACTIVE"
  | "TRIAL"
  | "SUSPENDED"
  | "CANCELLED";
export type SubscriptionStatus =
  | "PENDING"
  | "ACTIVE"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED";
export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
export type TransactionStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "REFUNDED"
  | "ROLLED_BACK";
export type TransactionType =
  | "SUBSCRIPTION_PAYMENT"
  | "SUBSCRIPTION_UPGRADE"
  | "SUBSCRIPTION_DOWNGRADE"
  | "SUBSCRIPTION_REFUND";

export interface IPlan {
  _id: string;
  name: string;
  code: string;
  description?: string;
  priceInMinor: number;
  currency: string;
  billingInterval: "MONTHLY" | "YEARLY";
  intervalCount: number;
  features: string[];
  limits?: { members?: number };
  stripePriceId?: string;
  isActive: boolean;
}

export interface IOrganization {
  _id: string;
  name: string;
  contactEmail: string;
  contactPhone?: string;
  billingEmail: string;
  address?: string;
  status: OrganizationStatus;
  createdAt?: string;
}

export interface ISubscription {
  _id: string;
  organizationId: string;
  planId: IPlan | string;
  status: SubscriptionStatus;
  isCurrent: boolean;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  canceledAt?: string;
}

export interface IPaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPage: number;
  };
}

export interface IPayment {
  _id: string;
  organizationId: IOrganization | string;
  subscriptionId: ISubscription | string;
  planId: IPlan | string;
  amountInMinor: number;
  currency: string;
  status: PaymentStatus;
  invoiceUrl?: string;
  failureReason?: string;
  paidAt?: string;
  createdAt?: string;
}

export interface ITransaction {
  _id: string;
  organizationId: IOrganization | string;
  paymentId?: IPayment | string;
  type: TransactionType;
  status: TransactionStatus;
  amountInMinor: number;
  currency: string;
  description?: string;
  occurredAt: string;
}

export interface IInvitation {
  _id: string;
  email: string;
  role: Extract<TRole, "ORG_ADMIN" | "ORG_MEMBER">;
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
  expiresAt: string;
}

export interface IOrganizationOverview {
  organization: IOrganization;
  members: {
    total: number;
    byRole: Array<{ _id: TRole; count: number }>;
  };
  currentSubscription: ISubscription | null;
  payments: { total: number; successfulTotalsByCurrency: Array<{ _id: string; amountInMinor: number; count: number }> };
  transactions: { total: number };
  recentPayments: IPayment[];
  recentTransactions: ITransaction[];
}

export interface IPlatformOverview {
  organizations: { total: number; byStatus: Array<{ _id: OrganizationStatus; count: number }> };
  subscriptions: { total: number; byStatus: Array<{ _id: SubscriptionStatus; count: number }> };
  payments: {
    total: number;
    byStatus: Array<{ _id: PaymentStatus; count: number }>;
    successfulTotalsByCurrency: Array<{ _id: string; amountInMinor: number; count: number }>;
  };
  transactions: { total: number; byStatus: Array<{ _id: TransactionStatus; count: number }> };
  recentPayments: IPayment[];
  recentTransactions: ITransaction[];
}

export interface IOnboardingResult {
  organization: IOrganization;
  admin: Pick<IUser, "_id" | "name" | "email" | "role" | "organizationId" | "status">;
  subscription: ISubscription;
}
