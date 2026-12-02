"use client";

import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { backendRequest } from "@/services/query-api";
import type { IUser } from "@/types/auth.type";
import {
  buttonClassName,
  inputClassName,
  StatusBanner,
} from "@/components/modules/Management/shared";

export function InvitationAcceptForm({ token }: { token: string }) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const accept = useMutation({
    mutationFn: (payload: { token: string; name: string; password: string }) =>
      backendRequest<IUser>("invitations/accept", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });

  if (accept.isSuccess) {
    return (
      <div className="rounded-2xl border bg-card p-7 text-center">
        <h1 className="text-2xl font-semibold">Invitation accepted</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your account is ready. Sign in to open your workspace.</p>
        <Link className={`${buttonClassName} mt-6`} href="/login">Go to sign in</Link>
      </div>
    );
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    accept.mutate({ token, name, password });
  };

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-semibold">Accept your invitation</h1>
      <p className="mt-2 text-sm text-muted-foreground">Create your account to join the organization.</p>
      <div className="mt-5">
        <StatusBanner error={accept.error?.message} />
      </div>
      <form className="mt-4 space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>Your name</span>
          <input className={inputClassName} required minLength={2} maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Password</span>
          <input className={inputClassName} type="password" autoComplete="new-password" required minLength={6} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <button className={`${buttonClassName} w-full`} type="submit" disabled={!token || accept.isPending}>
          {accept.isPending ? "Accepting..." : "Accept invitation"}
        </button>
      </form>
    </div>
  );
}
