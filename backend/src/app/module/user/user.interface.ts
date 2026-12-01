import { ObjectId, UserRole, UserStatus } from "../common/common.interface";

export const Role = {
  ...UserRole,
  ADMIN: UserRole.PLATFORM_ADMIN,
  STORE_MANAGER: UserRole.ORG_ADMIN,
  CUSTOMER: UserRole.ORG_MEMBER,
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const IsActive = {
  ACTIVE: UserStatus.ACTIVE,
  BLOCKED: UserStatus.SUSPENDED,
  INACTIVE: UserStatus.INVITED,
} as const;

export type IAuthProvider = {
  provider: string;
  providerId: string;
};

export interface IUser {
  _id: ObjectId;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  organizationId?: ObjectId;
  status: UserStatus;
  phone?: string;
  picture?: string;
  auths: IAuthProvider[];
  isVerified: boolean;
  isDeleted: boolean;
  passwordChangedAt?: Date;
  lastLoginAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}