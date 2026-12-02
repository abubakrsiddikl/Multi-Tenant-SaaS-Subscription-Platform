"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IUser } from "@/types/auth.type";
import {
  buttonClassName,
  ErrorState,
  inputClassName,
  LoadingState,
  PageHeading,
  StatusBanner,
} from "./shared";

export function ProfileManagement() {
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: () => backendRequest<IUser>("user/me"),
  });

  const update = useMutation({
    mutationFn: (payload: { name: string; phone?: string; address?: string }) =>
      backendRequest<IUser>(`user/update/${profile.data?.data._id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      setSuccess("Profile updated.");
      setFormError("");
      await queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
    },
    onError: (error) => {
      setFormError(error.message);
      setSuccess("");
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const normalizedPhone = String(formData.get("phone") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    if (
      normalizedPhone &&
      !/^(?:\+8801\d{9}|01\d{9})$/.test(normalizedPhone)
    ) {
      setFormError("Use a Bangladesh mobile number: 01XXXXXXXXX or +8801XXXXXXXXX.");
      setSuccess("");
      return;
    }
    update.mutate({
      name,
      phone: normalizedPhone || undefined,
      address: address || undefined,
    });
  };

  return (
    <>
      <PageHeading
        title="My profile"
        description="Update your personal details and review your account status."
      />
      {profile.isPending ? (
        <LoadingState />
      ) : profile.isError ? (
        <ErrorState message={profile.error.message} />
      ) : (
        <section className="max-w-2xl rounded-xl border bg-card p-5">
          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            <div><p className="text-sm text-muted-foreground">Email</p><p className="mt-1 font-medium">{profile.data.data.email}</p></div>
            <div><p className="text-sm text-muted-foreground">Role</p><p className="mt-1 font-medium">{profile.data.data.role.replaceAll("_", " ")}</p></div>
          </div>
          <StatusBanner error={formError} success={success} />
          <form className="space-y-4" onSubmit={onSubmit}>
            <label className="block space-y-1 text-sm">
              <span>Name</span>
              <input name="name" className={inputClassName} required minLength={2} maxLength={50} defaultValue={profile.data.data.name} />
            </label>
            <label className="block space-y-1 text-sm">
              <span>Phone</span>
              <input name="phone" className={inputClassName} inputMode="tel" placeholder="01XXXXXXXXX" defaultValue={profile.data.data.phone ?? ""} />
            </label>
            <label className="block space-y-1 text-sm">
              <span>Address</span>
              <textarea name="address" className={`${inputClassName} min-h-24 py-2`} maxLength={200} defaultValue={profile.data.data.address ?? ""} />
            </label>
            <button className={buttonClassName} type="submit" disabled={update.isPending}>
              {update.isPending ? "Saving..." : "Save profile"}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
