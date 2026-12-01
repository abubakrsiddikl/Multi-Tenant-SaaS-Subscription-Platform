import { model, Schema } from "mongoose";
import { BillingInterval } from "../common/common.interface";
import { IPlan } from "./plan.interface";

const planSchema = new Schema<IPlan>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    code: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, trim: true, maxlength: 500 },
    priceInMinor: { type: Number, required: true, min: 0 },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 3,
      maxlength: 3,
      default: "USD",
    },
    billingInterval: {
      type: String,
      enum: Object.values(BillingInterval),
      required: true,
    },
    intervalCount: { type: Number, required: true, min: 1, default: 1 },
    features: { type: [String], default: [] },
    limits: {
      members: { type: Number, min: 1 },
    },
    stripePriceId: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

planSchema.index({ code: 1 }, { unique: true });

export const Plan = model<IPlan>("Plan", planSchema);