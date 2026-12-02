import Stripe from "stripe";
import httpStatus from "http-status-codes";
import { connection, type ClientSession, Types } from "mongoose";
import { getStripe, getStripeWebhookSecret } from "../../config/stripe";
import AppError from "../../errorHelper/AppError";
import {
  OrganizationStatus,
  PaymentStatus,
  SubscriptionStatus,
  TransactionStatus,
  TransactionType,
  WebhookStatus,
} from "../common/common.interface";
import { Organization } from "../organization/organization.model";
import { Plan } from "../plan/plan.model";
import { Subscription } from "../subscription/subscription.model";
import { WebhookEvent } from "../webhookEvent/webhookEvent.model";
import { Transaction } from "../transaction/transaction.model";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { Payment } from "./payment.model";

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

const getPaymentListOptions = (query: Record<string, unknown>) => {
  const page = parsePositiveInteger(query.page, "page", 1);
  const limit = parsePositiveInteger(query.limit, "limit", 10, 100);
  if (!Number.isSafeInteger((page - 1) * limit)) {
    throw new AppError(httpStatus.BAD_REQUEST, "page is too large");
  }
  const sort = parseQueryValue(query.sort, "sort") ?? "-createdAt";
  const requestedStatus = parseQueryValue(query.status, "status");
  const status = requestedStatus
    ? Object.values(PaymentStatus).find(
        (paymentStatus) => paymentStatus === requestedStatus,
      )
    : undefined;

  if (
    ![
      "createdAt",
      "-createdAt",
      "paidAt",
      "-paidAt",
      "amountInMinor",
      "-amountInMinor",
      "status",
      "-status",
    ].includes(sort)
  ) {
    throw new AppError(httpStatus.BAD_REQUEST, "Unsupported payment sort field");
  }
  if (requestedStatus && !status) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid payment status");
  }

  return {
    page,
    limit,
    sort,
    status,
  };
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

const listPayments = async (
  filter: Record<string, unknown>,
  query: Record<string, unknown>,
) => {
  const { page, limit, sort, status } = getPaymentListOptions(query);
  const paymentFilter = { ...filter };
  if (status) {
    paymentFilter.status = status;
  }
  const builderQuery = { page: String(page), limit: String(limit), sort };
  const queryBuilder = new QueryBuilder(
    Payment.find(paymentFilter),
    builderQuery,
  );
  queryBuilder.sort().paginate();

  const [data, meta] = await Promise.all([
    queryBuilder
      .build()
      .populate("organizationId", "name")
      .populate("subscriptionId", "status currentPeriodStart currentPeriodEnd")
      .populate("planId", "name priceInMinor currency billingInterval"),
    queryBuilder.getMeta(),
  ]);
  return { data, meta };
};

const listPlatformPayments = async (query: Record<string, unknown>) => {
  const filter: Record<string, unknown> = {};
  const organizationId = parseQueryValue(query.organizationId, "organizationId");
  if (organizationId) {
    if (!Types.ObjectId.isValid(organizationId)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid organization ID");
    }
    filter.organizationId = new Types.ObjectId(organizationId);
  }
  return listPayments(filter, query);
};

const listOrganizationPayments = async (
  actor: unknown,
  query: Record<string, unknown>,
) => listPayments({ organizationId: getOrganizationId(actor) }, query);

const getInvoice = async (actor: unknown, paymentId: string) => {
  if (!Types.ObjectId.isValid(paymentId)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid payment ID");
  }

  const payment = await Payment.findOne({
    _id: paymentId,
    organizationId: getOrganizationId(actor),
  });
  if (!payment) {
    throw new AppError(httpStatus.NOT_FOUND, "Payment not found");
  }
  if (!payment.stripeInvoiceId) {
    throw new AppError(httpStatus.NOT_FOUND, "Invoice is not available yet");
  }

  const invoice = await getStripe().invoices.retrieve(payment.stripeInvoiceId);
  return {
    paymentId: payment._id,
    invoiceId: invoice.id,
    number: invoice.number,
    status: invoice.status,
    amountPaid: invoice.amount_paid,
    amountDue: invoice.amount_due,
    currency: invoice.currency.toUpperCase(),
    hostedInvoiceUrl: invoice.hosted_invoice_url,
    invoicePdf: invoice.invoice_pdf,
    createdAt: toDate(invoice.created),
    dueAt: toDate(invoice.due_date),
  };
};

const stripeId = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : value?.id;

const getLocalSubscription = async (
  stripeSubscriptionId: string | undefined,
  localSubscriptionId?: string | null,
  session?: ClientSession,
) => {
  let subscription = stripeSubscriptionId
    ? await Subscription.findOne({ stripeSubscriptionId }).session(session ?? null)
    : null;

  if (!subscription && localSubscriptionId) {
    if (!Types.ObjectId.isValid(localSubscriptionId)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid local subscription ID");
    }
    subscription = await Subscription.findById(localSubscriptionId).session(
      session ?? null,
    );
  }

  if (!subscription) {
    throw new AppError(httpStatus.NOT_FOUND, "Subscription not found");
  }
  return subscription;
};

const toDate = (timestamp: number | null | undefined) =>
  timestamp ? new Date(timestamp * 1000) : undefined;

const getSubscriptionStatus = (status: Stripe.Subscription.Status) => {
  if (status === "active" || status === "trialing") {
    return SubscriptionStatus.ACTIVE;
  }
  if (status === "canceled") {
    return SubscriptionStatus.CANCELLED;
  }
  if (status === "incomplete_expired") {
    return SubscriptionStatus.EXPIRED;
  }
  if (status === "past_due" || status === "unpaid") {
    return SubscriptionStatus.FAILED;
  }
  return SubscriptionStatus.PENDING;
};

const updateLocalSubscription = async (
  stripeSubscription: Stripe.Subscription,
  session: ClientSession,
) => {
  const subscription = await getLocalSubscription(
    stripeSubscription.id,
    stripeSubscription.metadata.subscriptionId,
    session,
  );
  const firstItem = stripeSubscription.items.data[0];
  const plan = firstItem
    ? await Plan.findOne({ stripePriceId: firstItem.price.id }).session(session)
    : null;

  subscription.stripeSubscriptionId = stripeSubscription.id;
  subscription.stripeCustomerId = stripeId(stripeSubscription.customer);
  subscription.status = getSubscriptionStatus(stripeSubscription.status);
  subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;
  subscription.canceledAt = toDate(stripeSubscription.canceled_at);
  subscription.currentPeriodStart = toDate(firstItem?.current_period_start);
  subscription.currentPeriodEnd = toDate(firstItem?.current_period_end);
  subscription.trialEndsAt = toDate(stripeSubscription.trial_end);
  subscription.isCurrent =
    subscription.status !== SubscriptionStatus.CANCELLED &&
    subscription.status !== SubscriptionStatus.EXPIRED;

  if (plan) {
    subscription.planId = plan._id;
  }

  await subscription.save({ session });

  if (subscription.status === SubscriptionStatus.ACTIVE) {
    await Organization.findByIdAndUpdate(
      subscription.organizationId,
      { status: OrganizationStatus.ACTIVE },
      { session },
    );
  } else if (subscription.status === SubscriptionStatus.CANCELLED) {
    await Organization.findByIdAndUpdate(
      subscription.organizationId,
      { status: OrganizationStatus.CANCELLED },
      { session },
    );
  }

  return subscription;
};

const handleCheckoutSession = async (
  event: Stripe.Event,
  stripeSubscription: Stripe.Subscription | undefined,
  dbSession: ClientSession,
) => {
  const session = event.data.object as Stripe.Checkout.Session;
  const payment = await Payment.findOne({
    stripeCheckoutSessionId: session.id,
  }).session(dbSession);
  if (!payment) {
    throw new AppError(httpStatus.NOT_FOUND, "Checkout payment not found");
  }

  const paymentSucceeded =
    event.type === "checkout.session.async_payment_succeeded" ||
    session.payment_status === "paid" ||
    session.payment_status === "no_payment_required";
  const paymentFailed =
    event.type === "checkout.session.async_payment_failed" ||
    event.type === "checkout.session.expired";

  if (paymentSucceeded) {
    payment.status = PaymentStatus.SUCCESS;
    payment.paidAt = new Date();
    payment.failureReason = undefined;
  } else if (paymentFailed) {
    payment.status = PaymentStatus.FAILED;
    payment.failureReason = "Stripe checkout payment failed or expired";
  }
  payment.stripePaymentIntentId = stripeId(session.payment_intent);
  await payment.save({ session: dbSession });

  const stripeSubscriptionId = stripeId(session.subscription);
  if (stripeSubscriptionId) {
    if (stripeSubscription) {
      await updateLocalSubscription(stripeSubscription, dbSession);
    }
  } else {
    const subscription = await Subscription.findById(
      payment.subscriptionId,
    ).session(dbSession);
    if (!subscription) {
      throw new AppError(httpStatus.NOT_FOUND, "Subscription not found");
    }
    if (paymentSucceeded) {
      subscription.status = SubscriptionStatus.ACTIVE;
      await Organization.findByIdAndUpdate(
        subscription.organizationId,
        { status: OrganizationStatus.ACTIVE },
        { session: dbSession },
      );
    } else if (paymentFailed) {
      subscription.status = SubscriptionStatus.FAILED;
    }
    await subscription.save({ session: dbSession });
  }

  return payment._id;
};

const handleInvoice = async (
  event: Stripe.Event,
  dbSession: ClientSession,
) => {
  const invoice = event.data.object as Stripe.Invoice;
  const subscriptionReference =
    invoice.parent?.subscription_details?.subscription;
  const stripeSubscriptionId = stripeId(subscriptionReference);
  const localSubscriptionId =
    invoice.parent?.subscription_details?.metadata?.subscriptionId;

  if (!stripeSubscriptionId && !localSubscriptionId) {
    return undefined;
  }

  const subscription = await getLocalSubscription(
    stripeSubscriptionId,
    localSubscriptionId,
    dbSession,
  );
  const paymentStatus =
    event.type === "invoice.paid"
      ? PaymentStatus.SUCCESS
      : PaymentStatus.FAILED;
  let payment =
    (await Payment.findOne({ stripeInvoiceId: invoice.id }).session(
      dbSession,
    )) ??
    (await Payment.findOne({
      subscriptionId: subscription._id,
      stripeCheckoutSessionId: { $exists: true },
      stripeInvoiceId: { $exists: false },
      status: { $in: [PaymentStatus.PENDING, PaymentStatus.SUCCESS] },
    })
      .sort({ createdAt: -1 })
      .session(dbSession));

  if (!payment) {
    payment = new Payment({
      organizationId: subscription.organizationId,
      subscriptionId: subscription._id,
      planId: subscription.planId,
      amountInMinor:
        paymentStatus === PaymentStatus.SUCCESS
          ? invoice.amount_paid
          : invoice.amount_due,
      currency: invoice.currency.toUpperCase(),
      status: paymentStatus,
    });
  }

  payment.stripeInvoiceId = invoice.id;
  payment.amountInMinor =
    paymentStatus === PaymentStatus.SUCCESS
      ? invoice.amount_paid
      : invoice.amount_due;
  payment.currency = invoice.currency.toUpperCase();
  payment.status = paymentStatus;
  payment.invoiceUrl = invoice.hosted_invoice_url ?? undefined;
  payment.paidAt =
    paymentStatus === PaymentStatus.SUCCESS ? new Date() : undefined;
  payment.failureReason =
    paymentStatus === PaymentStatus.FAILED
      ? "Stripe invoice payment failed"
      : undefined;
  await payment.save({ session: dbSession });

  await Transaction.findOneAndUpdate(
    { providerTransactionId: invoice.id },
    {
      $set: {
        organizationId: subscription.organizationId,
        paymentId: payment._id,
        type: TransactionType.SUBSCRIPTION_PAYMENT,
        status:
          paymentStatus === PaymentStatus.SUCCESS
            ? TransactionStatus.SUCCESS
            : TransactionStatus.FAILED,
        amountInMinor:
          paymentStatus === PaymentStatus.SUCCESS
            ? invoice.amount_paid
            : invoice.amount_due,
        currency: invoice.currency.toUpperCase(),
        description: "Stripe subscription invoice",
        occurredAt:
          toDate(invoice.status_transitions?.paid_at) ??
          toDate(invoice.created) ??
          new Date(),
      },
    },
    { upsert: true, new: true, runValidators: true, session: dbSession },
  );

  subscription.stripeSubscriptionId =
    stripeSubscriptionId ?? subscription.stripeSubscriptionId;
  subscription.status =
    paymentStatus === PaymentStatus.SUCCESS
      ? SubscriptionStatus.ACTIVE
      : SubscriptionStatus.FAILED;
  subscription.currentPeriodStart = toDate(invoice.period_start);
  subscription.currentPeriodEnd = toDate(invoice.period_end);
  await subscription.save({ session: dbSession });

  if (paymentStatus === PaymentStatus.SUCCESS) {
    await Organization.findByIdAndUpdate(
      subscription.organizationId,
      { status: OrganizationStatus.ACTIVE },
      { session: dbSession },
    );
  }

  return payment._id;
};

const stripeWebhook = async (rawBody: Buffer, signature: string) => {
  const stripe = getStripe();
  const webhookSecret = getStripeWebhookSecret();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      webhookSecret,
    );
  } catch {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid Stripe webhook signature");
  }

  let webhookEvent = await WebhookEvent.findOne({ eventId: event.id });
  if (!webhookEvent) {
    try {
      [webhookEvent] = await WebhookEvent.create([
        {
          eventId: event.id,
          eventType: event.type,
          status: WebhookStatus.RECEIVED,
        },
      ]);
    } catch (error) {
      const isDuplicateEvent =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000;
      if (!isDuplicateEvent) {
        throw error;
      }
      webhookEvent = await WebhookEvent.findOne({ eventId: event.id });
    }
  }
  if (!webhookEvent) {
    throw new AppError(
      httpStatus.INTERNAL_SERVER_ERROR,
      "Could not register Stripe webhook event",
    );
  }
  if (webhookEvent.status === WebhookStatus.PROCESSED) {
    return { received: true, duplicate: true };
  }

  const checkoutSession =
    event.type.startsWith("checkout.session.")
      ? (event.data.object as Stripe.Checkout.Session)
      : undefined;
  const checkoutSubscriptionId = stripeId(checkoutSession?.subscription);

  try {
    const checkoutSubscription =
      checkoutSubscriptionId &&
      typeof checkoutSession?.subscription === "string"
        ? await stripe.subscriptions.retrieve(checkoutSubscriptionId)
        : checkoutSession?.subscription &&
            typeof checkoutSession.subscription !== "string"
          ? checkoutSession.subscription
          : undefined;

    let duplicate = false;
    await connection.transaction(async (dbSession) => {
      duplicate = false;
      const currentEvent = await WebhookEvent.findOne({
        eventId: event.id,
      }).session(dbSession);
      if (!currentEvent) {
        throw new AppError(
          httpStatus.INTERNAL_SERVER_ERROR,
          "Stripe webhook event record disappeared",
        );
      }
      if (currentEvent.status === WebhookStatus.PROCESSED) {
        duplicate = true;
        return;
      }

      let paymentId: Types.ObjectId | undefined;
      switch (event.type) {
        case "checkout.session.completed":
        case "checkout.session.async_payment_succeeded":
        case "checkout.session.async_payment_failed":
        case "checkout.session.expired":
          paymentId = await handleCheckoutSession(
            event,
            checkoutSubscription,
            dbSession,
          );
          break;
        case "invoice.paid":
        case "invoice.payment_failed":
          paymentId = await handleInvoice(event, dbSession);
          break;
        case "customer.subscription.created":
        case "customer.subscription.updated":
        case "customer.subscription.deleted":
          await updateLocalSubscription(
            event.data.object as Stripe.Subscription,
            dbSession,
          );
          break;
      }

      currentEvent.status = WebhookStatus.PROCESSED;
      currentEvent.processedAt = new Date();
      currentEvent.paymentId = paymentId;
      currentEvent.failureReason = undefined;
      await currentEvent.save({ session: dbSession });
    });

    return { received: true, duplicate };
  } catch (error) {
    await WebhookEvent.updateOne(
      { eventId: event.id, status: { $ne: WebhookStatus.PROCESSED } },
      {
        $set: {
          status: WebhookStatus.FAILED,
          failureReason:
            error instanceof Error
              ? error.message.slice(0, 500)
              : "Webhook failed",
        },
      },
    );
    throw error;
  }
};

export const PaymentServices = {
  listPlatformPayments,
  listOrganizationPayments,
  getInvoice,
  stripeWebhook,
};
