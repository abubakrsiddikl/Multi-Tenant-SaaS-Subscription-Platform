import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/config/env";

const allowedRoots = new Set([
  "auth",
  "dashboard",
  "invitations",
  "organizations",
  "payments",
  "plans",
  "subscriptions",
  "transactions",
  "user",
]);

type LoginResult = {
  success?: boolean;
  data?: {
    accessToken?: string;
    [key: string]: unknown;
  };
};

async function forwardRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const [root] = path;

  if (!root || !allowedRoots.has(root)) {
    return NextResponse.json(
      { success: false, message: "Unsupported API endpoint" },
      { status: 404 },
    );
  }

  const accessToken = (await cookies()).get("accessToken")?.value;
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers.set("content-type", contentType);
  }

  const incomingAuthorization = request.headers.get("authorization");
  if (accessToken) {
    headers.set("authorization", `Bearer ${accessToken}`);
  } else if (incomingAuthorization) {
    headers.set("authorization", incomingAuthorization);
  }

  const endpoint = path.map((segment) => encodeURIComponent(segment)).join("/");
  const backendUrl = `${env.baseUrl.replace(/\/+$/, "")}/${endpoint}${request.nextUrl.search}`;
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const backendResponse = await fetch(backendUrl, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: "no-store",
  });

  if (backendResponse.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  let responseBody = await backendResponse.text();
  let accessTokenToSet: string | undefined;
  const isLoginRequest =
    request.method === "POST" &&
    path.length === 2 &&
    path[0] === "auth" &&
    path[1] === "login";

  if (isLoginRequest && backendResponse.ok) {
    const loginResult = JSON.parse(responseBody) as LoginResult;
    if (loginResult.success) {
      const loginData = loginResult.data;
      const token = loginData?.accessToken;
      if (!loginData || !token) {
        return NextResponse.json(
          {
            success: false,
            message: "Backend login response did not include an access token",
          },
          { status: 502 },
        );
      }

      const safeData = { ...loginData };
      delete safeData.accessToken;
      accessTokenToSet = token;
      responseBody = JSON.stringify({ ...loginResult, data: safeData });
    }
  }

  const forwardedResponse = new NextResponse(responseBody, {
    status: backendResponse.status,
    headers: {
      "content-type":
        backendResponse.headers.get("content-type") ?? "application/json",
    },
  });

  if (accessTokenToSet) {
    forwardedResponse.cookies.set("accessToken", accessTokenToSet, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
    });
  }

  return forwardedResponse;
}

export const GET = forwardRequest;
export const POST = forwardRequest;
export const PATCH = forwardRequest;
export const DELETE = forwardRequest;
