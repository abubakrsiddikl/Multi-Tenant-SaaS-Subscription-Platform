import bcryptjs from "bcryptjs";
import mongoose, { Types } from "mongoose";
import { envVars } from "./app/config/env";
import {
  BillingInterval,
  OrganizationStatus,
  SubscriptionStatus,
  UserRole,
  UserStatus,
} from "./app/module/common/common.interface";
import { Organization } from "./app/module/organization/organization.model";
import { Plan } from "./app/module/plan/plan.model";
import { Subscription } from "./app/module/subscription/subscription.model";
import { User } from "./app/module/user/user.model";
import { dbConnect } from "./app/utils/dbConnect";

const getDemoEmail = (email: string | undefined, fallback: string) =>
  (email || fallback).trim().toLowerCase();

const saveDemoUser = async (
  email: string,
  name: string,
  role: UserRole,
  passwordHash: string,
  organizationId?: Types.ObjectId,
) => {
  const user = (await User.findOne({ email })) ?? new User({ email });
  user.name = name;
  user.email = email;
  user.password = passwordHash;
  user.role = role;
  user.organizationId = organizationId;
  user.status = UserStatus.ACTIVE;
  user.isVerified = true;
  user.isDeleted = false;
  user.auths = [{ provider: "credentials", providerId: email }];
  await user.save();
  return user;
};

const requireSeedEnabled = () => {
  if (envVars.NODE_ENV === "production") {
    throw new Error("Demo seeding is disabled in production");
  }
  if (envVars.DEMO_SEED_ENABLED !== "true") {
    throw new Error("Set DEMO_SEED_ENABLED=true to run the demo seed");
  }
  const password = envVars.DEMO_SEED_PASSWORD;
  if (!password || password.length < 4) {
    throw new Error(
      "Set DEMO_SEED_PASSWORD to a password with at least 12 characters",
    );
  }
  return password;
};

export const seedDemoData = async (disconnectAfter = false) => {
  const password = requireSeedEnabled();
  await dbConnect();

  try {
    const rounds = Number(envVars.BCRYPT_SALT_ROUND);
    if (!Number.isInteger(rounds) || rounds < 4) {
      throw new Error("BCRYPT_SALT_ROUND must be a valid bcrypt cost");
    }
    const passwordHash = await bcryptjs.hash(password, rounds);

    const platformEmail = getDemoEmail(
      envVars.DEMO_PLATFORM_ADMIN_EMAIL,
      "platform-admin@seed.local",
    );
    const orgAdminEmail = getDemoEmail(
      envVars.DEMO_ORG_ADMIN_EMAIL,
      "org-admin@seed.local",
    );
    const memberEmail = getDemoEmail(
      envVars.DEMO_ORG_MEMBER_EMAIL,
      "org-member@seed.local",
    );
    if (new Set([platformEmail, orgAdminEmail, memberEmail]).size !== 3) {
      throw new Error("Demo account email addresses must be distinct");
    }

    const planCode = "demo-monthly";
    const stripePriceId = envVars.DEMO_SEED_STRIPE_PRICE_ID?.trim() || undefined;
    const planUpdate: Record<string, unknown> = {
      $set: {
          name: "Demo Monthly",
          code: planCode,
          description: "Local API testing plan",
          priceInMinor: 1200,
          currency: "USD",
          billingInterval: BillingInterval.MONTHLY,
          intervalCount: 1,
          features: ["Demo feature", "API access"],
          limits: { members: 10 },
          isActive: true,
      },
    };
    if (stripePriceId) {
      (planUpdate.$set as Record<string, unknown>).stripePriceId =
        stripePriceId;
    }
    const plan = await Plan.findOneAndUpdate(
      { code: planCode },
      planUpdate,
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
    if (!plan) {
      throw new Error("Could not create or update the demo plan");
    }

    const organization = await Organization.findOneAndUpdate(
      { name: "Demo Seed Organization" },
      {
        $set: {
          name: "Demo Seed Organization",
          contactEmail: orgAdminEmail,
          billingEmail: orgAdminEmail,
          contactPhone: "+8801712345678",
          address: "Local testing organization",
        },
        $setOnInsert: { status: OrganizationStatus.PENDING },
      },
      { upsert: true, new: true, runValidators: true },
    );
    if (!organization) {
      throw new Error("Could not create or update the demo organization");
    }

    const [platformAdmin, orgAdmin, orgMember] = await Promise.all([
      saveDemoUser(
        platformEmail,
        "Demo Platform Admin",
        UserRole.PLATFORM_ADMIN,
        passwordHash,
      ),
      saveDemoUser(
        orgAdminEmail,
        "Demo Organization Admin",
        UserRole.ORG_ADMIN,
        passwordHash,
        organization._id,
      ),
      saveDemoUser(
        memberEmail,
        "Demo Organization Member",
        UserRole.ORG_MEMBER,
        passwordHash,
        organization._id,
      ),
    ]);

    const subscription = await Subscription.findOneAndUpdate(
      { organizationId: organization._id, isCurrent: true },
      {
        $setOnInsert: {
          organizationId: organization._id,
          planId: plan._id,
          status: SubscriptionStatus.PENDING,
          isCurrent: true,
          cancelAtPeriodEnd: false,
        },
      },
      { upsert: true, new: true, runValidators: true },
    );
    if (!subscription) {
      throw new Error("Could not create or update the demo subscription");
    }

    console.log("Demo seed completed.");
    console.log(
      JSON.stringify(
        {
          accounts: [
            {
              role: platformAdmin.role,
              email: platformAdmin.email,
              userId: platformAdmin._id,
            },
            { role: orgAdmin.role, email: orgAdmin.email, userId: orgAdmin._id },
            {
              role: orgMember.role,
              email: orgMember.email,
              userId: orgMember._id,
            },
          ],
          organizationId: organization._id,
          planId: plan._id,
          subscriptionId: subscription._id,
          password: "Use the local DEMO_SEED_PASSWORD value; it is not printed.",
        },
        null,
        2,
      ),
    );
  } finally {
    if (disconnectAfter) {
      await mongoose.disconnect();
    }
  }
};

if (require.main === module) {
  seedDemoData(true).catch((error: unknown) => {
    console.error("Demo seed failed:", error);
    process.exitCode = 1;
  });
}
