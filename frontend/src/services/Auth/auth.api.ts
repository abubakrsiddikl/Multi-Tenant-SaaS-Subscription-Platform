/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import {
  loginSchema,
  registerSchema,
  userPromoteSchema,
} from "@/zodSchema/auth.schema";
import { apiRequest } from "../apiClient";

import jwt, { JwtPayload } from "jsonwebtoken";
import { deleteCookie, setCookie } from "./tokenHandlers";
import {
  getDefaultDashboardRoute,
  isValidRedirectForRole,
} from "@/utils/auth-utils";
import { redirect } from "next/navigation";
import { revalidateTag } from "next/cache";
import { zodValidator } from "@/lib/zodValidator";
import { ILoginResponse, IUser, TRole } from "@/types/auth.type";
import { IResponse } from "@/types";

// register api
export const registerUser = async (
  _currentState: any,
  formData: FormData,
): Promise<any> => {
  const data = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    terms: formData.get("terms") === "on",
  };

  const validatedFiled = registerSchema.safeParse(data);

  if (!validatedFiled.success) {
    return {
      success: false,
      errors: validatedFiled.error.issues.map((issue) => ({
        field: issue.path[0],
        message: issue.message,
      })),
    };
  }

  const res = await apiRequest("/user/register", {
    method: "POST",
    body: JSON.stringify(validatedFiled.data),
  });
  if (res.success) {
    await loginUser(_currentState, formData);
  }
  return res;
};

// login api
export const loginUser = async (
  _currentState: any,
  formData: FormData,
): Promise<any> => {
  const redirectTo = formData.get("redirect");

  const data = {
    email: formData.get("email"),
    password: formData.get("password"),
  };
  const validatedFiled = loginSchema.safeParse(data);
  if (!validatedFiled.success) {
    return {
      success: false,
      errors: validatedFiled.error.issues.map((issue) => ({
        field: issue.path[0],
        message: issue.message,
      })),
    };
  }

  const res = await apiRequest<ILoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(validatedFiled.data),
  });

  if (!res.success) {
    return { success: false, message: res.message };
  }
  // set token in httpOnly cookie
  await setCookie("accessToken", res.data.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  const verifiedToken: JwtPayload | string = jwt.verify(
    res.data.accessToken,
    process.env.JWT_ACCESS_SECRET as string,
  );
  if (typeof verifiedToken === "string") {
    throw new Error("Invalid Token");
  }
  const userRole: TRole = verifiedToken.role;

  if (redirectTo) {
    const requestedPath = redirectTo.toString();
    if (isValidRedirectForRole(requestedPath, userRole)) {
      redirect(`${requestedPath}?loggedIn=true`);
    } else {
      redirect(`${getDefaultDashboardRoute(userRole)}?loggedIn=true`);
    }
  } else {
    redirect(`${getDefaultDashboardRoute(userRole)}?loggedIn=true`);
  }
};

// logout

export const logoutUser = async () => {
  // console.log("handle logout start");
  await deleteCookie("accessToken");
  // const accessToken = await getCookie("accessToken");
  // console.log(accessToken)
  // await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/logout`, {
  //   method: "POST",
  //   credentials: "include",
  // });
  // console.log("logout");
  // revalidateTag("user-info", { expire: 0 });
  redirect("/login?loggedOut=true");
};

// get user profile
export const getUserProfile = async (): Promise<IUser> => {
  const res = await apiRequest<IUser>("/user/me", {
    cache: "no-store",
    method: "GET",
  });
  return res.data;
};

// get All users
export const getAllUsers = async (
  queryString?: string,
): Promise<IResponse<IUser[]>> => {
  const res = await apiRequest<IUser[]>(`/user/all-users?${queryString ?? ""}`);

  return res;
};

// update user profile
export async function updateMyProfile(id: string, formData: FormData) {
  // Create a new FormData with the data property
  const uploadFormData = new FormData();

  // Get all form fields except the file
  const data: any = {};
  formData.forEach((value, key) => {
    if (key !== "file" && value) {
      data[key] = value;
    }
  });

  // Add the data as JSON string
  uploadFormData.append("data", JSON.stringify(data));

  // Add the file if it exists
  const file = formData.get("file");
  if (file && file instanceof File && file.size > 0) {
    uploadFormData.append("file", file);
  }

  const result = await apiRequest(`/user/update/${id}`, {
    method: "PATCH",
    body: uploadFormData,
  });

  revalidateTag("user-info", { expire: 0 });
  return result;
}

// update user role for admin
export const updateUserRole = async (
  userId: string,
  _prevState: any,
  newRole: FormData,
): Promise<any> => {
  const validationPayload = newRole.get("role");
  // console.log("before",validationPayload)
  const validatedPayload = zodValidator(
    { role: validationPayload },
    userPromoteSchema,
  );
  // console.log("after zod validtaion",validatedPayload)
  if (!validatedPayload.success || !validatedPayload.data) {
    return {
      success: false,
      message: "Validation failed",
      formData: validationPayload,
      errors: validatedPayload.errors || null,
    };
  }
  const res = await apiRequest<IUser>(`/user/promote/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ role: validatedPayload.data?.role }),
  });

  revalidateTag("user-info", { expire: 0 });
  return res;
};