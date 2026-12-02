import bcryptjs from "bcryptjs";
import httpStatus from "http-status-codes";
import { envVars } from "../../config/env";

import { IAuthProvider, IUser, Role } from "./user.interface";
import { User } from "./user.model";
import AppError from "../../errorHelper/AppError";
import { JwtPayload } from "jsonwebtoken";
import { QueryBuilder } from "../../utils/QueryBuilder";

const createUser = async (payload: Partial<IUser>) => {
  const { phone, email, password, ...rest } = payload;

  const isUserExist = await User.findOne({ email });

  if (isUserExist) {
    throw new AppError(httpStatus.BAD_REQUEST, "User Already Exist");
  }

  const hashedPassword = await bcryptjs.hash(
    password as string,
    Number(envVars.BCRYPT_SALT_ROUND),
  );

  const authProvider: IAuthProvider = {
    provider: "credentials",
    providerId: email as string,
  };

  const user = await User.create({
    phone,
    email,
    password: hashedPassword,
    auths: [authProvider],
    ...rest,
  });

  return user;
};

const updateUser = async (
  userId: string,
  payload: Partial<IUser>,
  decodedToken: JwtPayload,
) => {
  const isPlatformAdmin = decodedToken.role === Role.PLATFORM_ADMIN;
  const filter: Record<string, unknown> = { _id: userId };

  if (!isPlatformAdmin) {
    if (String(decodedToken.userId) !== userId) {
      throw new AppError(httpStatus.FORBIDDEN, "You are not authorized");
    }
    if (!decodedToken.organizationId) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "User is not associated with an organization",
      );
    }
    filter.organizationId = decodedToken.organizationId;
  }

  const allowedFields: (keyof IUser)[] = isPlatformAdmin
    ? ["name", "phone", "picture", "isVerified", "isDeleted", "status"]
    : ["name", "phone", "picture"];
  const safePayload: Partial<IUser> = {};
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      Object.assign(safePayload, { [field]: payload[field] });
    }
  }

  const updatedUser = await User.findOneAndUpdate(
    filter,
    { $set: safePayload },
    { new: true, runValidators: true },
  ).select("-password");

  if (!updatedUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  return updatedUser;
};

// * promote user to admin
const promoteUser = async (userId: string, newRole: Role) => {
  const isUserExist = await User.findById(userId);
  if (!isUserExist) {
    throw new AppError(httpStatus.BAD_REQUEST, "User Not Found");
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { role: newRole },
    { new: true, runValidators: true },
  ).select("-password");
  return updatedUser;
};
const getMe = async (userId: string) => {
  const user = await User.findById(userId).select("-password");
  return {
    data: user,
  };
};

const getAllUser = async (query: Record<string, string>) => {
  const queryBuilder = new QueryBuilder(User.find(), query);

  await queryBuilder.filter();
  queryBuilder.search(["email", "phone", "name"]).sort().paginate();

  const [data, meta] = await Promise.all([
    queryBuilder.build().select("-password"),
    queryBuilder.getMeta(),
  ]);

  return { data, meta };
};

export const UserServices = {
  createUser,
  updateUser,
  promoteUser,
  getMe,
  getAllUser
};
