import { ObjectId, OrganizationStatus } from "../common/common.interface";

export interface IOrganization {
  name: string;
  contactEmail: string;
  contactPhone?: string;
  billingEmail: string;
  address?: string;
  status: OrganizationStatus;
  createdAt?: Date;
  updatedAt?: Date;
}