import {
  ObjectId,
  TransactionStatus,
  TransactionType,
} from "../common/common.interface";

export interface ITransaction {
  organizationId: ObjectId;
  paymentId?: ObjectId;
  type: TransactionType;
  status: TransactionStatus;
  amountInMinor: number;
  currency: string;
  description?: string;
  providerTransactionId?: string;
  occurredAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}