import { notImplementedService } from "../common/notImplemented";

const createForPaidOnboarding = async (_payload: unknown) =>
  notImplementedService("Organization paid onboarding");
const listOrganizations = async (_query: Record<string, unknown>) =>
  notImplementedService("Platform organization list");
const getOrganization = async (_organizationId: string) =>
  notImplementedService("Platform organization detail");
const updateOrganizationStatus = async (
  _organizationId: string,
  _status: string,
) => notImplementedService("Organization status update");
const getMine = async (_actor: unknown) =>
  notImplementedService("Organization profile retrieval");
const updateMine = async (_actor: unknown, _payload: unknown) =>
  notImplementedService("Organization profile update");
const listMembers = async (_actor: unknown) =>
  notImplementedService("Organization member list");
const updateMemberRole = async (
  _actor: unknown,
  _userId: string,
  _role: string,
) => notImplementedService("Organization member role update");
const removeMember = async (_actor: unknown, _userId: string) =>
  notImplementedService("Organization member removal");

export const OrganizationServices = {
  createForPaidOnboarding,
  listOrganizations,
  getOrganization,
  updateOrganizationStatus,
  getMine,
  updateMine,
  listMembers,
  updateMemberRole,
  removeMember,
};