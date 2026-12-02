import bcryptjs from "bcryptjs";
import { connection, Types } from "mongoose";
import httpStatus from "http-status-codes";
import { envVars } from "../../config/env";
import AppError from "../../errorHelper/AppError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import {
  OrganizationStatus,
  SubscriptionStatus,
  UserRole,
} from "../common/common.interface";
import { Plan } from "../plan/plan.model";
import { Subscription } from "../subscription/subscription.model";
import { User } from "../user/user.model";
import { Organization } from "./organization.model";
import { IOrganization } from "./organization.interface";

type OnboardingPayload = Pick<
  IOrganization,
  "name" | "contactEmail" | "contactPhone" | "billingEmail" | "address"
> & {
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  planId: string;
};

const getOrganizationId = (actor: unknown): Types.ObjectId => {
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

const parseQueryString = (value: unknown, key: string) => {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new AppError(httpStatus.BAD_REQUEST, `${key} must be a string`);
  }
  return value.trim();
};

const parsePositiveInteger = (
  value: unknown,
  key: string,
  fallback: number,
) => {
  const parsedValue = parseQueryString(value, key);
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
  return numberValue;
};

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getOrganization = async (organizationId: string | Types.ObjectId) => {
  if (!Types.ObjectId.isValid(organizationId)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid organization ID");
  }
  const organization = await Organization.findById(organizationId);
  if (!organization) {
    throw new AppError(httpStatus.NOT_FOUND, "Organization not found");
  }
  return organization;
};

const getMemberId = (userId: string) => {
  if (!Types.ObjectId.isValid(userId)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid member ID");
  }
  return new Types.ObjectId(userId);
};

const createForPaidOnboarding = async (payload: OnboardingPayload) => {
  if (!Types.ObjectId.isValid(payload.planId)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid plan ID");
  }

  const adminEmail = payload.adminEmail.trim().toLowerCase();
  const activePlan = await Plan.exists({
    _id: payload.planId,
    isActive: true,
  });
  if (!activePlan) {
    throw new AppError(httpStatus.NOT_FOUND, "Active plan not found");
  }
  const existingAdmin = await User.exists({ email: adminEmail });
  if (existingAdmin) {
    throw new AppError(httpStatus.CONFLICT, "Admin email is already in use");
  }

  const password = await bcryptjs.hash(
    payload.adminPassword,
    Number(envVars.BCRYPT_SALT_ROUND),
  );

  try {
    return await connection.transaction(async (session) => {
      const plan = await Plan.findOne({
        _id: payload.planId,
        isActive: true,
      }).session(session);
      if (!plan) {
        throw new AppError(httpStatus.NOT_FOUND, "Active plan not found");
      }

      const existingAdmin = await User.findOne({ email: adminEmail }).session(
        session,
      );
      if (existingAdmin) {
        throw new AppError(httpStatus.CONFLICT, "Admin email is already in use");
      }

      const [organization] = await Organization.create(
        [
          {
            name: payload.name,
            contactEmail: payload.contactEmail,
            contactPhone: payload.contactPhone,
            billingEmail: payload.billingEmail,
            address: payload.address,
            status: OrganizationStatus.PENDING,
          },
        ],
        { session },
      );

      const [admin] = await User.create(
        [
          {
            name: payload.adminName,
            email: adminEmail,
            password,
            role: UserRole.ORG_ADMIN,
            organizationId: organization._id,
            auths: [{ provider: "credentials", providerId: adminEmail }],
          },
        ],
        { session },
      );

      const [subscription] = await Subscription.create(
        [
          {
            organizationId: organization._id,
            planId: plan._id,
            status: SubscriptionStatus.PENDING,
            isCurrent: true,
          },
        ],
        { session },
      );

      return {
        organization,
        admin: {
          _id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          organizationId: admin.organizationId,
          status: admin.status,
        },
        subscription,
      };
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000 &&
      "keyPattern" in error &&
      typeof error.keyPattern === "object" &&
      error.keyPattern !== null &&
      "email" in error.keyPattern
    ) {
      throw new AppError(httpStatus.CONFLICT, "Admin email is already in use");
    }
    throw error;
  }
};

const listOrganizations = async (query: Record<string, unknown>) => {
  const page = parsePositiveInteger(query.page, "page", 1);
  const limit = Math.min(parsePositiveInteger(query.limit, "limit", 10), 100);
  const searchTerm = parseQueryString(query.searchTerm, "searchTerm");
  const status = parseQueryString(query.status, "status");
  const sort = parseQueryString(query.sort, "sort") ?? "-createdAt";

  if (searchTerm && searchTerm.length > 100) {
    throw new AppError(httpStatus.BAD_REQUEST, "searchTerm cannot exceed 100 characters");
  }
  if (
    !["createdAt", "-createdAt", "name", "-name", "status", "-status"].includes(
      sort,
    )
  ) {
    throw new AppError(httpStatus.BAD_REQUEST, "Unsupported sort field");
  }
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip)) {
    throw new AppError(httpStatus.BAD_REQUEST, "page is too large");
  }

  if (status) {
    const validStatus = Object.values(OrganizationStatus).find(
      (candidate) => candidate === status,
    );
    if (!validStatus) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid organization status");
    }
  }

  const builderQuery: Record<string, string> = {
    page: String(page),
    limit: String(limit),
    sort,
  };
  if (status) {
    builderQuery.status = status;
  }
  if (searchTerm) {
    builderQuery.searchTerm = escapeRegex(searchTerm);
  }

  const queryBuilder = new QueryBuilder(Organization.find(), builderQuery);
  await queryBuilder.filter();
  if (searchTerm) {
    queryBuilder.search(["name", "contactEmail", "billingEmail"]);
  }
  queryBuilder.sort().paginate();

  const [data, meta] = await Promise.all([
    queryBuilder.build(),
    queryBuilder.getMeta(),
  ]);

  return { data, meta };
};

const getOrganizationById = async (organizationId: string) =>
  getOrganization(organizationId);

const updateOrganizationStatus = async (
  organizationId: string,
  status: OrganizationStatus,
) => {
  if (!Types.ObjectId.isValid(organizationId)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid organization ID");
  }
  const organization = await Organization.findByIdAndUpdate(
    organizationId,
    { status },
    { new: true, runValidators: true },
  );
  if (!organization) {
    throw new AppError(httpStatus.NOT_FOUND, "Organization not found");
  }
  return organization;
};

const getMine = async (actor: unknown) => {
  const organizationId = getOrganizationId(actor);
  const organization = await getOrganization(organizationId);
  if (
    typeof actor !== "object" ||
    actor === null ||
    !("role" in actor) ||
    actor.role !== UserRole.ORG_MEMBER
  ) {
    return organization;
  }

  const subscription = await Subscription.findOne({
    organizationId,
    isCurrent: true,
  }).populate("planId", "name");
  const plan = subscription?.planId;
  return {
    _id: organization._id,
    name: organization.name,
    plan:
      plan && typeof plan === "object" && "name" in plan
        ? { name: plan.name }
        : null,
  };
};

const updateMine = async (actor: unknown, payload: Partial<IOrganization>) => {
  const organization = await Organization.findByIdAndUpdate(
    getOrganizationId(actor),
    { $set: payload },
    { new: true, runValidators: true },
  );
  if (!organization) {
    throw new AppError(httpStatus.NOT_FOUND, "Organization not found");
  }
  return organization;
};

const listMembers = async (actor: unknown) =>
  User.find({
    organizationId: getOrganizationId(actor),
    isDeleted: false,
  })
    .select("-password")
    .sort({ createdAt: 1 });

const updateMemberRole = async (
  actor: unknown,
  userId: string,
  role: UserRole.ORG_ADMIN | UserRole.ORG_MEMBER,
) => {
  const member = await User.findOneAndUpdate(
    {
      _id: getMemberId(userId),
      organizationId: getOrganizationId(actor),
      isDeleted: false,
    },
    { role },
    { new: true, runValidators: true },
  ).select("-password");

  if (!member) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Member not found in this organization",
    );
  }
  return member;
};

const removeMember = async (actor: unknown, userId: string) => {
  const member = await User.findOneAndUpdate(
    {
      _id: getMemberId(userId),
      organizationId: getOrganizationId(actor),
      isDeleted: false,
    },
    { isDeleted: true },
    { new: true, runValidators: true },
  ).select("-password");

  if (!member) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Member not found in this organization",
    );
  }
  return member;
};

export const OrganizationServices = {
  createForPaidOnboarding,
  listOrganizations,
  getOrganization: getOrganizationById,
  updateOrganizationStatus,
  getMine,
  updateMine,
  listMembers,
  updateMemberRole,
  removeMember,
};
