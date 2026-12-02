import { env } from "@/config/env";

export interface ApiEnvelope<T> {
  statusCode: number;
  success: boolean;
  message: string;
  data: T;
  meta?: {
    total: number;
    totalPage?: number;
    page?: number;
    limit?: number;
  };
}

export class BackendApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "BackendApiError";
  }
}

export async function backendRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  const response = await fetch(`${env.baseUrl.replace(/\/+$/, "")}/${path}`, {
    ...options,
    cache: "no-store",
    credentials: "include",
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { "content-type": "application/json" }
        : {}),
      ...options.headers,
    },
  });

  const result = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !result.success) {
    throw new BackendApiError(
      result.message || "The request could not be completed",
      response.status,
    );
  }

  return result;
}

export const queryKeys = {
  currentUser: ["current-user"] as const,
  platformOverview: ["dashboard", "platform"] as const,
  organizationOverview: ["dashboard", "organization"] as const,
  organizations: (query: string) => ["organizations", query] as const,
  plans: (query: string) => ["plans", query] as const,
  users: (query: string) => ["users", query] as const,
  members: ["organization", "members"] as const,
  organization: ["organization", "mine"] as const,
  subscription: ["subscription", "current"] as const,
  payments: (query: string, platform: boolean) =>
    ["payments", platform ? "platform" : "organization", query] as const,
  transactions: (query: string, platform: boolean) =>
    ["transactions", platform ? "platform" : "organization", query] as const,
};
