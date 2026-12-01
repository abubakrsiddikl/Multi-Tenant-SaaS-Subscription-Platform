import { notImplementedService } from "../common/notImplemented";

const listPlatformPayments = async (_query: Record<string, unknown>) =>
  notImplementedService("Platform payment list");
const listOrganizationPayments = async (
  _actor: unknown,
  _query: Record<string, unknown>,
) => notImplementedService("Organization payment history");
const getInvoice = async (_actor: unknown, _paymentId: string) =>
  notImplementedService("Payment invoice retrieval");
const stripeWebhook = async (_event: unknown) =>
  notImplementedService("Stripe webhook processing");

export const PaymentServices = {
  listPlatformPayments,
  listOrganizationPayments,
  getInvoice,
  stripeWebhook,
};