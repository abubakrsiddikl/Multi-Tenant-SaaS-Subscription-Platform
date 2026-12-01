import { BillingInterval } from "../common/common.interface";

export interface IPlan {
  name: string;
  code: string;
  description?: string;
  priceInMinor: number;
  currency: string;
  billingInterval: BillingInterval;
  intervalCount: number;
  features: string[];
  limits?: {
    members?: number;
  };
  stripePriceId?: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}