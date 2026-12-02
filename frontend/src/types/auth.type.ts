export type TRole = "PLATFORM_ADMIN" | "ORG_ADMIN" | "ORG_MEMBER";

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: TRole;
  organizationId?: string;
  status: "ACTIVE" | "INVITED" | "SUSPENDED";
  phone?: string;
  picture?: string;
  address?: string;
  isVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ILoginResponse {
  accessToken: string;
  user: IUser;
}