import { notImplementedService } from "../common/notImplemented";

const getPlatformOverview = async () =>
  notImplementedService("Platform dashboard overview");
const getOrganizationOverview = async (_actor: unknown) =>
  notImplementedService("Organization dashboard overview");

export const DashboardServices = {
  getPlatformOverview,
  getOrganizationOverview,
};