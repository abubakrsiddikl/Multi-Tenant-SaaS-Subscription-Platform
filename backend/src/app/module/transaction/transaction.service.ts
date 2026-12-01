import { notImplementedService } from "../common/notImplemented";

const listPlatformTransactions = async (_query: Record<string, unknown>) =>
  notImplementedService("Platform transaction list");
const listOrganizationTransactions = async (
  _actor: unknown,
  _query: Record<string, unknown>,
) => notImplementedService("Organization transaction history");

export const TransactionServices = {
  listPlatformTransactions,
  listOrganizationTransactions,
};