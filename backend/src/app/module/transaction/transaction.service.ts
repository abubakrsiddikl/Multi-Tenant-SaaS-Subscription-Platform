import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelper/AppError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import {
  TransactionStatus,
  TransactionType,
} from "../common/common.interface";
import { Transaction } from "./transaction.model";

const parseQueryValue = (value: unknown, key: string) => {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(httpStatus.BAD_REQUEST, `${key} must be a non-empty string`);
  }
  return value.trim();
};

const parsePositiveInteger = (
  value: unknown,
  key: string,
  fallback: number,
  maximum?: number,
) => {
  const parsedValue = parseQueryValue(value, key);
  if (parsedValue === undefined) {
    return fallback;
  }
  if (!/^[1-9]\d*$/.test(parsedValue)) {
    throw new AppError(httpStatus.BAD_REQUEST, `${key} must be a positive integer`);
  }

  const numberValue = Number(parsedValue);
  if (!Number.isSafeInteger(numberValue)) {
    throw new AppError(httpStatus.BAD_REQUEST, `${key} is too large`);
  }
  if (maximum && numberValue > maximum) {
    throw new AppError(httpStatus.BAD_REQUEST, `${key} cannot exceed ${maximum}`);
  }
  return numberValue;
};

const getOrganizationId = (actor: unknown) => {
  if (
    typeof actor !== "object" ||
    actor === null ||
    !("organizationId" in actor)
  ) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "User is not associated with an organization",
    );
  }

  const organizationId = actor.organizationId;
  if (organizationId instanceof Types.ObjectId) {
    return organizationId;
  }
  if (
    typeof organizationId !== "string" ||
    !Types.ObjectId.isValid(organizationId)
  ) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "User is not associated with an organization",
    );
  }
  return new Types.ObjectId(organizationId);
};

const listTransactions = async (
  filter: Record<string, unknown>,
  query: Record<string, unknown>,
) => {
  const page = parsePositiveInteger(query.page, "page", 1);
  const limit = parsePositiveInteger(query.limit, "limit", 10, 100);
  if (!Number.isSafeInteger((page - 1) * limit)) {
    throw new AppError(httpStatus.BAD_REQUEST, "page is too large");
  }

  const sort = parseQueryValue(query.sort, "sort") ?? "-occurredAt";
  if (
    ![
      "occurredAt",
      "-occurredAt",
      "amountInMinor",
      "-amountInMinor",
      "status",
      "-status",
    ].includes(sort)
  ) {
    throw new AppError(httpStatus.BAD_REQUEST, "Unsupported transaction sort field");
  }

  const requestedStatus = parseQueryValue(query.status, "status");
  const status = requestedStatus
    ? Object.values(TransactionStatus).find(
        (transactionStatus) => transactionStatus === requestedStatus,
      )
    : undefined;
  if (requestedStatus && !status) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid transaction status");
  }

  const requestedType = parseQueryValue(query.type, "type");
  const type = requestedType
    ? Object.values(TransactionType).find(
        (transactionType) => transactionType === requestedType,
      )
    : undefined;
  if (requestedType && !type) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid transaction type");
  }

  const transactionFilter = { ...filter };
  if (status) {
    transactionFilter.status = status;
  }
  if (type) {
    transactionFilter.type = type;
  }

  const builderQuery = {
    page: String(page),
    limit: String(limit),
    sort,
  };
  const queryBuilder = new QueryBuilder(
    Transaction.find(transactionFilter),
    builderQuery,
  );
  queryBuilder.sort().paginate();

  const [data, meta] = await Promise.all([
    queryBuilder
      .build()
      .populate("organizationId", "name")
      .populate("paymentId", "status amountInMinor currency stripeInvoiceId"),
    queryBuilder.getMeta(),
  ]);
  return { data, meta };
};

const listPlatformTransactions = async (query: Record<string, unknown>) => {
  const filter: Record<string, unknown> = {};
  const organizationId = parseQueryValue(query.organizationId, "organizationId");
  if (organizationId) {
    if (!Types.ObjectId.isValid(organizationId)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid organization ID");
    }
    filter.organizationId = new Types.ObjectId(organizationId);
  }
  return listTransactions(filter, query);
};

const listOrganizationTransactions = async (
  actor: unknown,
  query: Record<string, unknown>,
) => listTransactions({ organizationId: getOrganizationId(actor) }, query);

export const TransactionServices = {
  listPlatformTransactions,
  listOrganizationTransactions,
};
