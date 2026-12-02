"use client";

import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { backendRequest } from "@/services/query-api";
import {
  buttonClassName,
  inputClassName,
  StatusBanner,
} from "@/components/modules/Management/shared";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const forgotPassword = useMutation({
    mutationFn: (value: string) =>
      backendRequest<null>("auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: value }),
      }),
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    forgotPassword.mutate(email);
  };

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-semibold">Reset your password</h1>
      <p className="mt-2 text-sm text-muted-foreground">We’ll email you a secure password reset link.</p>
      <div className="mt-5">
        <StatusBanner
          error={forgotPassword.error?.message}
          success={forgotPassword.isSuccess ? "If your account is eligible, a reset link has been sent." : undefined}
        />
      </div>
      <form className="mt-4 space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>Email</span>
          <input className={inputClassName} type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <button className={`${buttonClassName} w-full`} type="submit" disabled={forgotPassword.isPending}>
          {forgotPassword.isPending ? "Sending..." : "Send reset link"}
        </button>
      </form>
    </div>
  );
}
