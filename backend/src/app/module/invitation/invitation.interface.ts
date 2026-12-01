import {
  InvitationStatus,
  ObjectId,
  UserRole,
} from "../common/common.interface";

export interface IInvitation {
  organizationId: ObjectId;
  email: string;
  role: UserRole.ORG_ADMIN | UserRole.ORG_MEMBER;
  invitedBy: ObjectId;
  tokenHash: string;
  status: InvitationStatus;
  expiresAt: Date;
  acceptedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}