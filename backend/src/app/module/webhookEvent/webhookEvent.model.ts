import { model, Schema } from "mongoose";
import { WebhookStatus } from "../common/common.interface";
import { IWebhookEvent } from "./webhookEvent.interface";

const webhookEventSchema = new Schema<IWebhookEvent>(
  {
    eventId: { type: String, required: true },
    eventType: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(WebhookStatus),
      default: WebhookStatus.RECEIVED,
      required: true,
    },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    processedAt: Date,
    failureReason: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);

webhookEventSchema.index({ eventId: 1 }, { unique: true });
webhookEventSchema.index({ status: 1, createdAt: 1 });

export const WebhookEvent = model<IWebhookEvent>(
  "WebhookEvent",
  webhookEventSchema,
);