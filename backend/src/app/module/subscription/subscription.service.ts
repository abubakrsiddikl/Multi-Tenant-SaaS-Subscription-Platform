import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import Stripe from "stripe";
import { envVars } from "../../config/env";
import AppError from "../../errorHelper/AppError";
import { getStripe } from "../../config/stripe";
import {
  BillingInterval,
  PaymentStatus,
  SubscriptionStatus,
} from "../common/common.interface";
import { Organization } from "../organization/organization.model";
import { Payment } from "../payment/payment.model";
import { Plan } from "../plan/plan.model";
import { IPlan } from "../plan/plan.interface";
import { Subscription } from "./subscription.model";

const validateStripePrice = (stripePrice: Stripe.Price, plan: IPlan) => {
  // console.log("stripePrice", stripePrice);
  // console.log("plan", plan);
  const stripeInterval =
    plan.billingInterval === BillingInterval.MONTHLY ? "month" : "year";
  if (
    !stripePrice.active ||
    stripePrice.type !== "recurring" ||
    stripePrice.unit_amount !== plan.priceInMinor ||
    stripePrice.currency.toUpperCase() !== plan.currency.toUpperCase() ||
    stripePrice.recurring?.interval !== stripeInterval ||
    stripePrice.recurring?.interval_count !== plan.intervalCount
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Stripe price does not match the selected plan",
    );
  }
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

const getCurrent = async (actor: unknown) => {
  const subscription = await Subscription.findOne({
    organizationId: getOrganizationId(actor),
    isCurrent: true,
  }).populate("planId");

  if (!subscription) {
    throw new AppError(httpStatus.NOT_FOUND, "Current subscription not found");
  }

  return subscription;
};

const startCheckout = async (actor: unknown, planId: string) => {
  const organizationId = getOrganizationId(actor);
  const [organization, plan] = await Promise.all([
    Organization.findById(organizationId),
    Plan.findOne({ _id: planId, isActive: true }),
  ]);

  if (!organization) {
    throw new AppError(httpStatus.NOT_FOUND, "Organization not found");
  }
  if (!plan) {
    throw new AppError(httpStatus.NOT_FOUND, "Active plan not found");
  }
  if (!plan.stripePriceId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Stripe price is not configured for this plan",
    );
  }

  const stripe = getStripe();
  const stripePrice = await stripe.prices.retrieve(plan.stripePriceId);
  validateStripePrice(stripePrice, plan);

  let subscription = await Subscription.findOne({
    organizationId,
    isCurrent: true,
  });

  if (subscription?.status === SubscriptionStatus.ACTIVE) {
    throw new AppError(
      httpStatus.CONFLICT,
      "An active subscription already exists; use plan change",
    );
  }
  if (subscription?.stripeSubscriptionId) {
    throw new AppError(
      httpStatus.CONFLICT,
      "An existing Stripe subscription must be resolved first",
    );
  }

  if (!subscription) {
    subscription = await Subscription.create({
      organizationId,
      planId: plan._id,
      status: SubscriptionStatus.PENDING,
      isCurrent: true,
    });
  } else {
    subscription.planId = plan._id;
    subscription.status = SubscriptionStatus.PENDING;
    await subscription.save();
  }

  const pendingPayments = await Payment.find({
    subscriptionId: subscription._id,
    status: PaymentStatus.PENDING,
  }).sort({ createdAt: -1 });

  if (pendingPayments.length > 0) {
    const pendingPayment = pendingPayments[0];
    if (pendingPayment.stripeCheckoutSessionId) {
      const previousSession = await stripe.checkout.sessions.retrieve(
        pendingPayment.stripeCheckoutSessionId,
      );
      if (
        String(pendingPayment.planId) === String(plan._id) &&
        previousSession.status === "open" &&
        previousSession.url
      ) {
        return {
          checkoutUrl: previousSession.url,
          checkoutSessionId: previousSession.id,
        };
      }
      if (previousSession.status === "complete") {
        throw new AppError(
          httpStatus.CONFLICT,
          "Checkout is being processed; try again shortly",
        );
      }
      if (previousSession.status === "open") {
        await stripe.checkout.sessions.expire(previousSession.id);
      }
    }

    pendingPayment.status = PaymentStatus.FAILED;
    pendingPayment.failureReason = "Checkout session expired or was replaced";
    await pendingPayment.save();
  }

  if (!subscription.stripeCustomerId) {
    const customer = await stripe.customers.create({
      name: organization.name,
      email: organization.billingEmail,
      metadata: { organizationId: String(organizationId) },
    });
    subscription.stripeCustomerId = customer.id;
    await subscription.save();
  }

  const payment = await Payment.create({
    organizationId,
    subscriptionId: subscription._id,
    planId: plan._id,
    amountInMinor: plan.priceInMinor,
    currency: plan.currency,
    status: PaymentStatus.PENDING,
  });
  const metadata = {
    organizationId: String(organizationId),
    subscriptionId: String(subscription._id),
    planId: String(plan._id),
    paymentId: String(payment._id),
  };
  const frontendUrl = envVars.FRONTEND_URL.replace(/\/+$/, "");

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: subscription.stripeCustomerId,
      line_items: [{ price: plan.stripePriceId, quantity: 1 }],
      success_url: `${frontendUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/billing/cancel`,
      client_reference_id: String(subscription._id),
      metadata,
      subscription_data: { metadata },
    });

    if (!session.url) {
      throw new AppError(
        httpStatus.BAD_GATEWAY,
        "Stripe did not return a checkout URL",
      );
    }

    payment.stripeCheckoutSessionId = session.id;
    await payment.save();

    return { checkoutUrl: session.url, checkoutSessionId: session.id };
  } catch (error) {
    payment.status = PaymentStatus.FAILED;
    payment.failureReason =
      error instanceof Error ? error.message.slice(0, 500) : "Checkout failed";
    await payment.save();
    throw error;
  }
};

const changePlan = async (actor: unknown, planId: string) => {
  const organizationId = getOrganizationId(actor);
  const [subscription, plan] = await Promise.all([
    Subscription.findOne({ organizationId, isCurrent: true }),
    Plan.findOne({ _id: planId, isActive: true }),
  ]);

  if (!subscription) {
    throw new AppError(httpStatus.NOT_FOUND, "Current subscription not found");
  }
  if (!plan) {
    throw new AppError(httpStatus.NOT_FOUND, "Active plan not found");
  }
  if (subscription.status !== SubscriptionStatus.ACTIVE) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Only active subscriptions can change plans",
    );
  }
  if (!subscription.stripeSubscriptionId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Stripe subscription is not available",
    );
  }
  if (!plan.stripePriceId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Stripe price is not configured for this plan",
    );
  }
  if (subscription.cancelAtPeriodEnd) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Subscription is scheduled to cancel",
    );
  }
  if (String(subscription.planId) === String(plan._id)) {
    return subscription;
  }

  const stripe = getStripe();
  const stripePrice = await stripe.prices.retrieve(plan.stripePriceId);
  validateStripePrice(stripePrice, plan);
  const stripeSubscription = await stripe.subscriptions.retrieve(
    subscription.stripeSubscriptionId,
  );
  if (stripeSubscription.pending_update) {
    throw new AppError(
      httpStatus.CONFLICT,
      "A plan change is already being processed",
    );
  }
  const item = stripeSubscription.items.data[0];
  if (!item) {
    throw new AppError(
      httpStatus.BAD_GATEWAY,
      "Stripe subscription has no plan item",
    );
  }

  const updatedSubscription = await stripe.subscriptions.update(
    stripeSubscription.id,
    {
      items: [{ id: item.id, price: plan.stripePriceId }],
      proration_behavior: "always_invoice",
      payment_behavior: "pending_if_incomplete",
    },
  );

  return {
    subscriptionId: subscription._id,
    requestedPlanId: plan._id,
    stripeStatus: updatedSubscription.status,
  };
};

const cancel = async (actor: unknown) => {
  const subscription = await Subscription.findOne({
    organizationId: getOrganizationId(actor),
    isCurrent: true,
  });

  if (!subscription) {
    throw new AppError(httpStatus.NOT_FOUND, "Current subscription not found");
  }
  if (subscription.cancelAtPeriodEnd) {
    return subscription;
  }

  if (subscription.stripeSubscriptionId) {
    const stripeSubscription = await getStripe().subscriptions.update(
      subscription.stripeSubscriptionId,
      { cancel_at_period_end: true },
    );
    subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;
    subscription.canceledAt = stripeSubscription.canceled_at
      ? new Date(stripeSubscription.canceled_at * 1000)
      : new Date();
  } else {
    const pendingPayments = await Payment.find({
      subscriptionId: subscription._id,
      status: PaymentStatus.PENDING,
    });
    for (const payment of pendingPayments) {
      if (payment.stripeCheckoutSessionId) {
        const stripe = getStripe();
        const session = await stripe.checkout.sessions.retrieve(
          payment.stripeCheckoutSessionId,
        );
        if (session.status === "open") {
          await stripe.checkout.sessions.expire(session.id);
        }
      }
      payment.status = PaymentStatus.FAILED;
      payment.failureReason = "Subscription canceled";
      await payment.save();
    }
    subscription.status = SubscriptionStatus.CANCELLED;
    subscription.isCurrent = false;
    subscription.canceledAt = new Date();
  }

  await subscription.save();
  return subscription;
};

export const SubscriptionServices = {
  getCurrent,
  startCheckout,
  changePlan,
  cancel,
};
