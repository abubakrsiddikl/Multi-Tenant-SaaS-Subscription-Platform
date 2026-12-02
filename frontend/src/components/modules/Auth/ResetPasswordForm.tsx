"use client";

import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { backendRequest } from "@/services/query-api";
import {
  buttonClassName,
  inputClassName,
  StatusBanner,
} from "@/components/modules/Management/shared";

export function ResetPasswordForm({
  userId,
  token,
}: {
  userId: string;
  token: string;
}) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");
  const reset = useMutation({
    mutationFn: (payload: { id: string; newPassword: string }) =>
      backendRequest<null>("auth/reset-password", {
        method: "POST",
        credentials: "omit",
        headers: { authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }),
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }
    setFormError("");
    reset.mutate({ id: userId, newPassword });
  };

  if (reset.isSuccess) {
    return (
      <div className="rounded-2xl border bg-card p-7 text-center">
        <h1 className="text-2xl font-semibold">Password updated</h1>
        <Link className={`${buttonClassName} mt-6`} href="/login">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      <div className="mt-5">
        <StatusBanner error={formError || reset.error?.message} />
      </div>
      <form className="mt-4 space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>New password</span>
          <input className={inputClassName} type="password" autoComplete="new-password" required minLength={6} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Confirm new password</span>
          <input className={inputClassName} type="password" autoComplete="new-password" required minLength={6} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        </label>
        <button className={`${buttonClassName} w-full`} type="submit" disabled={!userId || !token || reset.isPending}>
          {reset.isPending ? "Updating..." : "Update password"}
        </button>
      </form>
    </div>
  );
}
