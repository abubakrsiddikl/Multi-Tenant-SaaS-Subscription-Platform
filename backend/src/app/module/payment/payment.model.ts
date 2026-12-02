import { model, Schema } from "mongoose";
import { PaymentStatus } from "../common/common.interface";
import { IPayment } from "./payment.interface";

const paymentSchema = new Schema<IPayment>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
    },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    amountInMinor: { type: Number, required: true, min: 0 },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },
    status: {
      type: String,
      enum: Object.values(PaymentStatus),
      default: PaymentStatus.PENDING,
      required: true,
    },
    stripeCheckoutSessionId: { type: String, trim: true },
    stripePaymentIntentId: { type: String, trim: true },
    stripeInvoiceId: { type: String, trim: true },
    invoiceUrl: { type: String, trim: true },
    failureReason: { type: String, maxlength: 500 },
    paidAt: Date,
  },
  { timestamps: true },
);

paymentSchema.index({ organizationId: 1, createdAt: -1 });
paymentSchema.index({ organizationId: 1, status: 1, createdAt: -1 });
paymentSchema.index(
  { stripeCheckoutSessionId: 1 },
  { unique: true, sparse: true },
);
paymentSchema.index(
  { stripePaymentIntentId: 1 },
  { unique: true, sparse: true },
);
paymentSchema.index({ stripeInvoiceId: 1 }, { unique: true, sparse: true });

export const Payment = model<IPayment>("Payment", paymentSchema);