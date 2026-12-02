import { createHash, randomBytes } from "crypto";
import bcryptjs from "bcryptjs";
import { connection, Types } from "mongoose";
import httpStatus from "http-status-codes";
import { envVars } from "../../config/env";
import AppError from "../../errorHelper/AppError";
import { sendEmail } from "../../utils/sendEmail";
import { InvitationStatus, UserRole } from "../common/common.interface";
import { Organization } from "../organization/organization.model";
import { User } from "../user/user.model";
import { Invitation } from "./invitation.model";

type CreateInvitationPayload = {
  email: string;
  role: UserRole.ORG_ADMIN | UserRole.ORG_MEMBER;
};

type AcceptInvitationPayload = {
  token: string;
  name: string;
  password: string;
};

const getObjectId = (value: unknown) => {
  if (value instanceof Types.ObjectId) {
    return value;
  }
  if (typeof value === "string" && Types.ObjectId.isValid(value)) {
    return new Types.ObjectId(value);
  }
  return undefined;
};

const getActor = (actor: unknown) => {
  if (typeof actor !== "object" || actor === null) {
    throw new AppError(httpStatus.FORBIDDEN, "Invalid organization admin");
  }

  const actorIds = actor as {
    userId?: unknown;
    organizationId?: unknown;
  };
  const userId = getObjectId(actorIds.userId);
  const organizationId = getObjectId(actorIds.organizationId);

  if (!userId || !organizationId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "User is not associated with an organization",
    );
  }

  return { userId, organizationId };
};

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

const create = async (
  actor: unknown,
  payload: CreateInvitationPayload,
) => {
  const { userId, organizationId } = getActor(actor);
  const email = payload.email.trim().toLowerCase();
  const organization = await Organization.findById(organizationId);

  if (!organization) {
    throw new AppError(httpStatus.NOT_FOUND, "Organization not found");
  }

  if (organization.status !== "ACTIVE") {
    throw new AppError(httpStatus.FORBIDDEN, "Organization is not active please payment your subscription to continue using our services");
  }

  const isUserExist = await User.findOne({ email });
  if (isUserExist) {
    throw new AppError(httpStatus.CONFLICT, "User email is already in use");
  }

  const existingInvitation = await Invitation.findOne({
    organizationId,
    email,
    status: InvitationStatus.PENDING,
  });
  if (existingInvitation && existingInvitation.expiresAt > new Date()) {
    throw new AppError(
      httpStatus.CONFLICT,
      "A pending invitation already exists for this email",
    );
  }
  if (existingInvitation) {
    existingInvitation.status = InvitationStatus.EXPIRED;
    await existingInvitation.save();
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const invitation = await Invitation.create({
    organizationId,
    email,
    role: payload.role,
    invitedBy: userId,
    tokenHash: hashToken(token),
    status: InvitationStatus.PENDING,
    expiresAt,
  });
  const invitationUrl = `${envVars.FRONTEND_URL.replace(/\/+$/, "")}/accept-invitation?token=${token}`;

  try {
    await sendEmail({
      to: email,
      subject: `Invitation to join ${organization.name}`,
      templateName: "organizationInvitation",
      templateData: {
        organizationName: organization.name,
        role: payload.role,
        invitationUrl,
        expiresAt: expiresAt.toLocaleDateString(),
      },
    });
  } catch (error) {
    await Invitation.findByIdAndDelete(invitation._id);
    throw error;
  }

  return {
    _id: invitation._id,
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    expiresAt: invitation.expiresAt,
  };
};

const accept = async (payload: AcceptInvitationPayload) => {
  const tokenHash = hashToken(payload.token);
  const existingInvitation = await Invitation.findOne({ tokenHash });

  if (!existingInvitation) {
    throw new AppError(httpStatus.NOT_FOUND, "Invitation not found");
  }
  if (existingInvitation.status !== InvitationStatus.PENDING) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invitation is not pending");
  }
  if (existingInvitation.expiresAt <= new Date()) {
    existingInvitation.status = InvitationStatus.EXPIRED;
    await existingInvitation.save();
    throw new AppError(httpStatus.GONE, "Invitation has expired");
  }

  const existingUser = await User.findOne({
    email: existingInvitation.email,
  });
  if (existingUser) {
    throw new AppError(httpStatus.CONFLICT, "User email is already in use");
  }

  const password = await bcryptjs.hash(
    payload.password,
    Number(envVars.BCRYPT_SALT_ROUND),
  );

  const result = await connection.transaction(async (session) => {
    const invitation = await Invitation.findOne({
      _id: existingInvitation._id,
      status: InvitationStatus.PENDING,
    }).session(session);

    if (!invitation) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invitation is not pending");
    }
    if (invitation.expiresAt <= new Date()) {
      invitation.status = InvitationStatus.EXPIRED;
      await invitation.save({ session });
      return { expired: true as const };
    }

    const isUserExist = await User.findOne({
      email: invitation.email,
    }).session(session);
    if (isUserExist) {
      throw new AppError(httpStatus.CONFLICT, "User email is already in use");
    }

    const [user] = await User.create(
      [
        {
          name: payload.name,
          email: invitation.email,
          password,
          role: invitation.role,
          organizationId: invitation.organizationId,
          auths: [
            { provider: "credentials", providerId: invitation.email },
          ],
        },
      ],
      { session },
    );

    invitation.status = InvitationStatus.ACCEPTED;
    invitation.acceptedAt = new Date();
    await invitation.save({ session });

    return {
      expired: false as const,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
        status: user.status,
      },
    };
  });

  if (result.expired) {
    throw new AppError(httpStatus.GONE, "Invitation has expired");
  }

  return result.user;
};

const revoke = async (actor: unknown, invitationId: string) => {
  const { organizationId } = getActor(actor);

  if (!Types.ObjectId.isValid(invitationId)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid invitation ID");
  }

  const invitation = await Invitation.findOneAndUpdate(
    {
      _id: invitationId,
      organizationId,
      status: InvitationStatus.PENDING,
    },
    { status: InvitationStatus.REVOKED },
    { new: true, runValidators: true },
  );

  if (!invitation) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Pending invitation not found in this organization",
    );
  }

  return invitation;
};

export const InvitationServices = { create, accept, revoke };
