"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type FormEvent } from "react";
import type { ILoginResponse } from "@/types/auth.type";
import { backendRequest, queryKeys } from "@/services/query-api";
import { getDefaultDashboardRoute, isValidRedirectForRole } from "@/utils/auth-utils";
import { buttonClassName, inputClassName } from "@/components/modules/Management/shared";

export function LoginForm() {
  const redirectInput = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const queryClient = useQueryClient();
  const login = useMutation({
    mutationFn: (credentials: { email: string; password: string }) =>
      backendRequest<ILoginResponse>("auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      }),
    onSuccess: ({ data }) => {
        queryClient.setQueryData(queryKeys.currentUser, {
          success: true,
          message: "User logged in successfully",
          statusCode: 200,
          data: data.user,
        });
      const requestedPath = redirectInput.current?.value ?? "";
      const destination = isValidRedirectForRole(requestedPath, data.user.role)
        ? requestedPath
        : getDefaultDashboardRoute(data.user.role);
      router.replace(destination);
      router.refresh();
    },
  });

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (redirectInput.current) {
      redirectInput.current.value = searchParams.get("redirect") ?? "";
    }
    if (emailInput.current) {
      emailInput.current.value = searchParams.get("email") ?? "";
    }
  }, []);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    login.mutate({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    });
  };

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4">
      <input ref={redirectInput} type="hidden" name="redirect" defaultValue="" />
      {login.isError && (
        <p role="alert" className="rounded-lg bg-destructive/5 p-3 text-sm text-destructive">
          {login.error.message}
        </p>
      )}
      <label className="block space-y-1.5 text-left text-sm font-medium">
        <span>Email</span>
        <input
          className={inputClassName}
          name="email"
          type="email"
          autoComplete="email"
          required
          ref={emailInput}
          defaultValue=""
        />
      </label>
      <label className="block space-y-1.5 text-left text-sm font-medium">
        <span>Password</span>
        <input
          className={inputClassName}
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={6}
          required
        />
      </label>
      <button className={`${buttonClassName} w-full`} type="submit" disabled={login.isPending}>
        {login.isPending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
