import { model, Schema } from "mongoose";
import {
  TransactionStatus,
  TransactionType,
} from "../common/common.interface";
import { ITransaction } from "./transaction.interface";

const transactionSchema = new Schema<ITransaction>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    type: {
      type: String,
      enum: Object.values(TransactionType),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(TransactionStatus),
      required: true,
    },
    amountInMinor: { type: Number, required: true, min: 0 },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },
    description: { type: String, trim: true, maxlength: 500 },
    providerTransactionId: { type: String, trim: true },
    occurredAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

transactionSchema.index({ organizationId: 1, occurredAt: -1 });
transactionSchema.index({ organizationId: 1, status: 1, occurredAt: -1 });
transactionSchema.index(
  { providerTransactionId: 1 },
  { unique: true, sparse: true },
);

export const Transaction = model<ITransaction>(
  "Transaction",
  transactionSchema,
);