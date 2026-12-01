import { ObjectId, WebhookStatus } from "../common/common.interface";

export interface IWebhookEvent {
  eventId: string;
  eventType: string;
  status: WebhookStatus;
  paymentId?: ObjectId;
  processedAt?: Date;
  failureReason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}