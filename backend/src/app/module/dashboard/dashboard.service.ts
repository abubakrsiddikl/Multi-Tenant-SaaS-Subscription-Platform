import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelper/AppError";
import {
  PaymentStatus,
} from "../common/common.interface";
import { Organization } from "../organization/organization.model";
import { Payment } from "../payment/payment.model";
import { Subscription } from "../subscription/subscription.model";
import { Transaction } from "../transaction/transaction.model";
import { User } from "../user/user.model";

type StatusCount = { _id: string; count: number };
type CurrencyTotal = { _id: string; amountInMinor: number; count: number };

const sumCounts = (counts: StatusCount[]) =>
  counts.reduce((total, item) => total + item.count, 0);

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

const getPlatformOverview = async () => {
  const [
    organizationStatuses,
    subscriptionStatuses,
    paymentStatuses,
    successfulPaymentTotals,
    transactionStatuses,
    recentPayments,
    recentTransactions,
  ] = await Promise.all([
    Organization.aggregate<StatusCount>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Subscription.aggregate<StatusCount>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate<StatusCount>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate<CurrencyTotal>([
      { $match: { status: PaymentStatus.SUCCESS } },
      {
        $group: {
          _id: "$currency",
          amountInMinor: { $sum: "$amountInMinor" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Transaction.aggregate<StatusCount>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Payment.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("organizationId", "name")
      .populate("planId", "name"),
    Transaction.find()
      .sort({ occurredAt: -1 })
      .limit(5)
      .populate("organizationId", "name"),
  ]);

  return {
    organizations: {
      total: sumCounts(organizationStatuses),
      byStatus: organizationStatuses,
    },
    subscriptions: {
      total: sumCounts(subscriptionStatuses),
      byStatus: subscriptionStatuses,
    },
    payments: {
      total: sumCounts(paymentStatuses),
      byStatus: paymentStatuses,
      successfulTotalsByCurrency: successfulPaymentTotals,
    },
    transactions: {
      total: sumCounts(transactionStatuses),
      byStatus: transactionStatuses,
    },
    recentPayments,
    recentTransactions,
  };
};

const getOrganizationOverview = async (actor: unknown) => {
  const organizationId = getOrganizationId(actor);
  const [
    organization,
    memberRoles,
    currentSubscription,
    paymentStatuses,
    successfulPaymentTotals,
    transactionStatuses,
    recentPayments,
    recentTransactions,
  ] = await Promise.all([
    Organization.findById(organizationId).select("name status createdAt"),
    User.aggregate<StatusCount>([
      { $match: { organizationId, isDeleted: false } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Subscription.findOne({ organizationId, isCurrent: true }).populate(
      "planId",
      "name priceInMinor currency billingInterval intervalCount features limits",
    ),
    Payment.aggregate<StatusCount>([
      { $match: { organizationId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate<CurrencyTotal>([
      { $match: { organizationId, status: PaymentStatus.SUCCESS } },
      {
        $group: {
          _id: "$currency",
          amountInMinor: { $sum: "$amountInMinor" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Transaction.aggregate<StatusCount>([
      { $match: { organizationId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Payment.find({ organizationId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("planId", "name"),
    Transaction.find({ organizationId })
      .sort({ occurredAt: -1 })
      .limit(5),
  ]);

  if (!organization) {
    throw new AppError(httpStatus.NOT_FOUND, "Organization not found");
  }

  const memberCount = memberRoles.reduce(
    (total, item) => total + item.count,
    0,
  );
  return {
    organization,
    members: {
      total: memberCount,
      byRole: memberRoles,
    },
    currentSubscription,
    payments: {
      total: sumCounts(paymentStatuses),
      byStatus: paymentStatuses,
      successfulTotalsByCurrency: successfulPaymentTotals,
    },
    transactions: {
      total: sumCounts(transactionStatuses),
      byStatus: transactionStatuses,
    },
    recentPayments,
    recentTransactions,
  };
};

export const DashboardServices = {
  getPlatformOverview,
  getOrganizationOverview,
};
