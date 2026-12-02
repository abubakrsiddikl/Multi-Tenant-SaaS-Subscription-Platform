import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, test } from "node:test";
import { Types } from "mongoose";

Object.assign(process.env, {
  PORT: "5000",
  DB_URL: "mongodb://127.0.0.1:27017/test",
  NODE_ENV: "development",
  JWT_ACCESS_SECRET: "test-access-secret-for-unit-tests",
  JWT_ACCESS_EXPIRES: "1d",
  JWT_REFRESH_SECRET: "test-refresh-secret-for-unit-tests",
  JWT_REFRESH_EXPIRES: "30d",
  BCRYPT_SALT_ROUND: "4",
  GOOGLE_CLIENT_SECRET: "test-google-secret",
  GOOGLE_CLIENT_ID: "test-google-client",
  GOOGLE_CALLBACK_URL: "http://localhost/callback",
  EXPRESS_SESSION_SECRET: "test-session-secret",
  FRONTEND_URL: "http://localhost:3000",
  CLOUDINARY_CLOUD_NAME: "test-cloud",
  CLOUDINARY_API_KEY: "test-key",
  CLOUDINARY_API_SECRET: "test-secret",
  SMTP_FROM: "Demo <demo@example.test>",
  RESEND_API_KEY: "test-email-key",
  STRIPE_SECRET_KEY: "sk_test_unit_test_secret",
  STRIPE_WEBHOOK_SECRET: "whsec_unit_test_secret",
});

const replacements: Array<{
  target: object;
  key: string;
  descriptor?: PropertyDescriptor;
}> = [];

const replace = (target: object, key: string, value: unknown) => {
  replacements.push({
    target,
    key,
    descriptor: Object.getOwnPropertyDescriptor(target, key),
  });
  Object.defineProperty(target, key, {
    configurable: true,
    writable: true,
    value,
  });
};

afterEach(() => {
  for (const replacement of replacements.splice(0).reverse()) {
    if (replacement.descriptor) {
      Object.defineProperty(
        replacement.target,
        replacement.key,
        replacement.descriptor,
      );
    } else {
      Reflect.deleteProperty(replacement.target, replacement.key);
    }
  }
});

const { UserServices } =
  require("../app/module/user/user.service") as typeof import("../app/module/user/user.service");
const { OrganizationServices } =
  require("../app/module/organization/organization.service") as typeof import("../app/module/organization/organization.service");
const { PaymentServices } =
  require("../app/module/payment/payment.service") as typeof import("../app/module/payment/payment.service");
const { User } =
  require("../app/module/user/user.model") as typeof import("../app/module/user/user.model");
const { Organization } =
  require("../app/module/organization/organization.model") as typeof import("../app/module/organization/organization.model");
const { Subscription } =
  require("../app/module/subscription/subscription.model") as typeof import("../app/module/subscription/subscription.model");
const { Plan } =
  require("../app/module/plan/plan.model") as typeof import("../app/module/plan/plan.model");
const { Payment } =
  require("../app/module/payment/payment.model") as typeof import("../app/module/payment/payment.model");
const { Transaction } =
  require("../app/module/transaction/transaction.model") as typeof import("../app/module/transaction/transaction.model");
const { WebhookEvent } =
  require("../app/module/webhookEvent/webhookEvent.model") as typeof import("../app/module/webhookEvent/webhookEvent.model");
const { connection } = require("mongoose") as typeof import("mongoose");
const { UserRole, SubscriptionStatus, WebhookStatus } =
  require("../app/module/common/common.interface") as typeof import("../app/module/common/common.interface");
const { envVars } =
  require("../app/config/env") as typeof import("../app/config/env");
const jwt = require("jsonwebtoken") as typeof import("jsonwebtoken");

const queryResult = <T>(value: T) => {
  const promise = Promise.resolve(value);
  return {
    session: () => promise,
    then: promise.then.bind(promise),
  };
};

const signStripeEvent = (event: Record<string, unknown>) => {
  const rawBody = Buffer.from(JSON.stringify(event));
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", envVars.STRIPE_WEBHOOK_SECRET!)
    .update(`${timestamp}.${rawBody.toString()}`)
    .digest("hex");
  return {
    rawBody,
    signature: `t=${timestamp},v1=${signature}`,
  };
};

test("auth middleware allows the correct role and denies a different role", async () => {
  const { checkAuth } =
    require("../app/middleware/checkAuth") as typeof import("../app/middleware/checkAuth");
  const userId = new Types.ObjectId();
  replace(User, "findOne", async () => ({
    _id: userId,
    email: "platform@example.test",
    role: UserRole.PLATFORM_ADMIN,
    organizationId: undefined,
    status: "ACTIVE",
    isDeleted: false,
  }));
  const token = jwt.sign(
    {
      userId,
      email: "platform@example.test",
      role: UserRole.PLATFORM_ADMIN,
    },
    envVars.JWT_ACCESS_SECRET,
  );
  const req = {
    cookies: {},
    headers: { authorization: `Bearer ${token}` },
  } as import("express").Request;
  const res = {} as import("express").Response;
  let allowedError: unknown;
  await checkAuth(UserRole.PLATFORM_ADMIN)(req, res, (error) => {
    allowedError = error;
  });
  assert.equal(allowedError, undefined);
  assert.equal(
    String((req as import("express").Request & {
      user?: { userId: Types.ObjectId };
    }).user?.userId),
    String(userId),
  );

  let deniedError: unknown;
  const originalLog = console.log;
  console.log = () => undefined;
  try {
    await checkAuth(UserRole.ORG_ADMIN)(req, res, (error) => {
      deniedError = error;
    });
  } finally {
    console.log = originalLog;
  }
  assert.ok(deniedError);
});

test("tenant user updates are scoped and cannot change their own role", async () => {
  const userId = new Types.ObjectId();
  const organizationId = new Types.ObjectId();
  let capturedFilter: Record<string, unknown> | undefined;
  let capturedUpdate: Record<string, unknown> | undefined;
  replace(
    User,
    "findOneAndUpdate",
    (
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
    ) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return {
      select: async () => ({ _id: userId, name: "Updated" }),
    };
    },
  );

  await UserServices.updateUser(
    String(userId),
    {
      name: "Updated",
      role: UserRole.PLATFORM_ADMIN,
      organizationId: new Types.ObjectId(),
    },
    {
      userId,
      organizationId,
      role: UserRole.ORG_ADMIN,
    } as never,
  );

  assert.equal(String(capturedFilter?.organizationId), String(organizationId));
  assert.equal((capturedUpdate?.$set as Record<string, unknown>).name, "Updated");
  assert.equal("role" in (capturedUpdate?.$set as object), false);
  assert.equal("organizationId" in (capturedUpdate?.$set as object), false);

  await assert.rejects(
    UserServices.updateUser(String(new Types.ObjectId()), { name: "Other" }, {
      userId,
      organizationId,
      role: UserRole.ORG_ADMIN,
    } as never),
    /authorized/i,
  );
});

test("organization members only receive organization and plan names", async () => {
  const organizationId = new Types.ObjectId();
  replace(Organization, "findById", async () => ({
    _id: organizationId,
    name: "Private Demo Org",
    billingEmail: "billing@example.test",
    contactEmail: "owner@example.test",
    address: "Private address",
  }));
  replace(Subscription, "findOne", () => ({
    populate: async () => ({ planId: { name: "Demo Plan" } }),
  }));

  const result = await OrganizationServices.getMine({
    organizationId,
    role: UserRole.ORG_MEMBER,
  });

  assert.deepEqual(result, {
    _id: organizationId,
    name: "Private Demo Org",
    plan: { name: "Demo Plan" },
  });
});

test("webhook replay is idempotent and only processes the event once", async () => {
  const eventId = "evt_duplicate_test";
  const eventRecords = new Map<string, Record<string, unknown> & {
    save: () => Promise<void>;
  }>();
  let transactionCount = 0;
  replace(WebhookEvent, "findOne", ({ eventId: id }: { eventId: string }) =>
    queryResult(eventRecords.get(id) ?? null),
  );
  replace(WebhookEvent, "create", async (docs: Record<string, unknown>[]) => {
    const record: Record<string, unknown> & { save: () => Promise<void> } = {
      ...docs[0],
      save: async () => {
        eventRecords.set(String(record["eventId"]), record);
      },
    };
    eventRecords.set(String(record["eventId"]), record);
    return [record];
  });
  replace(connection, "transaction", async (callback: (session: object) => Promise<void>) => {
    transactionCount += 1;
    await callback({});
  });

  const event = {
    id: eventId,
    object: "event",
    api_version: "2025-03-31.basil",
    created: Math.floor(Date.now() / 1000),
    data: { object: {} },
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type: "customer.updated",
  };
  const signed = signStripeEvent(event);

  const firstResult = await PaymentServices.stripeWebhook(
    signed.rawBody,
    signed.signature,
  );
  const secondResult = await PaymentServices.stripeWebhook(
    signed.rawBody,
    signed.signature,
  );

  assert.deepEqual(firstResult, { received: true, duplicate: false });
  assert.deepEqual(secondResult, { received: true, duplicate: true });
  assert.equal(transactionCount, 1);
  assert.equal(eventRecords.get(eventId)?.status, WebhookStatus.PROCESSED);
});

test("webhook database failure rolls back subscription changes", async () => {
  const organizationId = new Types.ObjectId();
  const subscriptionId = new Types.ObjectId();
  let activeSession: object | undefined;
  const initialSubscription = {
    _id: subscriptionId,
    organizationId,
    planId: new Types.ObjectId(),
    stripeSubscriptionId: "sub_rollback_test",
    status: SubscriptionStatus.ACTIVE,
    isCurrent: true,
    cancelAtPeriodEnd: false,
    save: async (options?: { session?: object }) => {
      assert.equal(options?.session, activeSession);
    },
  };
  const eventRecords = new Map<string, Record<string, unknown> & {
    save: () => Promise<void>;
  }>();
  replace(WebhookEvent, "findOne", ({ eventId: id }: { eventId: string }) =>
    queryResult(eventRecords.get(id) ?? null),
  );
  replace(WebhookEvent, "create", async (docs: Record<string, unknown>[]) => {
    const record: Record<string, unknown> & { save: () => Promise<void> } = {
      ...docs[0],
      save: async () => {
        eventRecords.set(String(record["eventId"]), record);
      },
    };
    eventRecords.set(String(record["eventId"]), record);
    return [record];
  });
  replace(WebhookEvent, "updateOne", async (
    filter: { eventId: string },
    update: { $set: Record<string, unknown> },
  ) => {
    const record = eventRecords.get(filter.eventId);
    if (record) Object.assign(record, update.$set);
  });
  replace(Subscription, "findOne", () => queryResult(initialSubscription));
  replace(Plan, "findOne", () => queryResult(null));
  replace(
    Organization,
    "findByIdAndUpdate",
    async (
      _id: Types.ObjectId,
      _update: Record<string, unknown>,
      options?: { session?: object },
    ) => {
      assert.equal(options?.session, activeSession);
    throw new Error("simulated organization write failure");
    },
  );
  replace(connection, "transaction", async (callback: (session: object) => Promise<void>) => {
    activeSession = {};
    const snapshot = { ...initialSubscription };
    try {
      await callback(activeSession);
    } catch (error) {
      Object.assign(initialSubscription, snapshot);
      throw error;
    }
  });

  const event = {
    id: "evt_rollback_test",
    object: "event",
    api_version: "2025-03-31.basil",
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: "sub_rollback_test",
        object: "subscription",
        customer: "cus_rollback_test",
        status: "canceled",
        cancel_at_period_end: false,
        canceled_at: Math.floor(Date.now() / 1000),
        trial_end: null,
        items: {
          data: [
            {
              price: { id: "price_rollback_test" },
              current_period_start: Math.floor(Date.now() / 1000),
              current_period_end: Math.floor(Date.now() / 1000) + 3600,
            },
          ],
        },
        metadata: { subscriptionId: String(subscriptionId) },
      },
    },
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type: "customer.subscription.deleted",
  };
  const signed = signStripeEvent(event);

  await assert.rejects(
    PaymentServices.stripeWebhook(signed.rawBody, signed.signature),
    /simulated organization write failure/,
  );

  assert.equal(initialSubscription.status, SubscriptionStatus.ACTIVE);
  assert.equal(initialSubscription.isCurrent, true);
  assert.equal(
    eventRecords.get("evt_rollback_test")?.status,
    WebhookStatus.FAILED,
  );
});
