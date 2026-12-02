"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IOrganization } from "@/types/saas.type";
import {
  buttonClassName,
  ErrorState,
  inputClassName,
  LoadingState,
  PageHeading,
  StatusBanner,
} from "./shared";

export function OrganizationSettings() {
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const queryClient = useQueryClient();
  const organization = useQuery({
    queryKey: queryKeys.organization,
    queryFn: () => backendRequest<IOrganization>("organizations/me"),
  });

  const update = useMutation({
    mutationFn: (payload: Partial<Pick<IOrganization, "name" | "contactEmail" | "contactPhone" | "billingEmail" | "address">>) =>
      backendRequest<IOrganization>("organizations/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      setSuccessMessage("Organization settings saved.");
      setErrorMessage("");
      await queryClient.invalidateQueries({ queryKey: queryKeys.organization });
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizationOverview });
    },
    onError: (error) => {
      setErrorMessage(error.message);
      setSuccessMessage("");
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    update.mutate({
      name: String(formData.get("name") ?? ""),
      contactEmail: String(formData.get("contactEmail") ?? ""),
      contactPhone: String(formData.get("contactPhone") ?? "") || undefined,
      billingEmail: String(formData.get("billingEmail") ?? ""),
      address: String(formData.get("address") ?? "") || undefined,
    });
  };

  return (
    <>
      <PageHeading
        title="Organization settings"
        description="Update contact and billing details for your workspace."
      />
      {organization.isPending ? (
        <LoadingState />
      ) : organization.isError ? (
        <ErrorState message={organization.error.message} />
      ) : (
        <section className="max-w-3xl rounded-xl border bg-card p-5">
          <StatusBanner error={errorMessage} success={successMessage} />
          <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
            <label className="space-y-1 text-sm">
              <span>Organization name</span>
              <input name="name" className={inputClassName} required minLength={2} maxLength={100} defaultValue={organization.data.data.name} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Contact email</span>
              <input name="contactEmail" className={inputClassName} required type="email" maxLength={254} defaultValue={organization.data.data.contactEmail} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Billing email</span>
              <input name="billingEmail" className={inputClassName} required type="email" maxLength={254} defaultValue={organization.data.data.billingEmail} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Contact phone</span>
              <input name="contactPhone" className={inputClassName} maxLength={30} defaultValue={organization.data.data.contactPhone ?? ""} />
            </label>
            <label className="space-y-1 text-sm md:col-span-2">
              <span>Address</span>
              <textarea name="address" className={`${inputClassName} min-h-24 py-2`} maxLength={300} defaultValue={organization.data.data.address ?? ""} />
            </label>
            <div className="md:col-span-2">
              <button className={buttonClassName} type="submit" disabled={update.isPending}>
                {update.isPending ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
