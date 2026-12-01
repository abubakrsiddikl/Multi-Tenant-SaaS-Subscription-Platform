import { ObjectId, PaymentStatus } from "../common/common.interface";

export interface IPayment {
  organizationId: ObjectId;
  subscriptionId: ObjectId;
  planId: ObjectId;
  amountInMinor: number;
  currency: string;
  status: PaymentStatus;
  stripeCheckoutSessionId?: string;
  stripePaymentIntentId?: string;
  stripeInvoiceId?: string;
  invoiceUrl?: string;
  failureReason?: string;
  paidAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}