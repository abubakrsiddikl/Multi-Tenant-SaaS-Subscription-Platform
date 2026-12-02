"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IOnboardingResult, IPlan } from "@/types/saas.type";
import {
  buttonClassName,
  ErrorState,
  formatMoney,
  inputClassName,
  LoadingState,
  StatusBanner,
} from "@/components/modules/Management/shared";

const initialForm = {
  name: "",
  contactEmail: "",
  contactPhone: "",
  billingEmail: "",
  address: "",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
  planId: "",
};

export function OrganizationOnboardingForm() {
  const [form, setForm] = useState(initialForm);
  const [errorMessage, setErrorMessage] = useState("");
  const [created, setCreated] = useState<IOnboardingResult | null>(null);
  const plans = useQuery({
    queryKey: queryKeys.plans("onboarding"),
    queryFn: () => backendRequest<IPlan[]>("plans?page=1&limit=100"),
  });
  const onboarding = useMutation({
    mutationFn: (payload: typeof initialForm) =>
      backendRequest<IOnboardingResult>("organizations/onboarding", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: ({ data }) => {
      setCreated(data);
      setErrorMessage("");
    },
    onError: (error) => setErrorMessage(error.message),
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onboarding.mutate(form);
  };

  if (created) {
    return (
      <div className="rounded-2xl border bg-card p-7 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700">✓</div>
        <h1 className="mt-4 text-2xl font-semibold">Workspace created</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with <strong>{created.admin.email}</strong> to continue to billing and start the selected subscription.
        </p>
        <Link className={`${buttonClassName} mt-6`} href={`/login?email=${encodeURIComponent(created.admin.email)}`}>
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-semibold">Create your organization</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Set up your workspace and its first organization administrator.
      </p>
      <StatusBanner error={errorMessage} />
      {plans.isPending ? (
        <LoadingState label="Loading available plans..." />
      ) : plans.isError ? (
        <ErrorState message={plans.error.message} />
      ) : (
        <form className="mt-6 space-y-6" onSubmit={onSubmit}>
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 text-sm font-semibold">Organization</legend>
            <label className="space-y-1 text-sm">
              <span>Name</span>
              <input className={inputClassName} required minLength={2} maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Contact email</span>
              <input className={inputClassName} type="email" required maxLength={254} value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Billing email</span>
              <input className={inputClassName} type="email" required maxLength={254} value={form.billingEmail} onChange={(event) => setForm({ ...form, billingEmail: event.target.value })} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Contact phone</span>
              <input className={inputClassName} maxLength={30} value={form.contactPhone} onChange={(event) => setForm({ ...form, contactPhone: event.target.value })} />
            </label>
            <label className="space-y-1 text-sm sm:col-span-2">
              <span>Address</span>
              <textarea className={`${inputClassName} min-h-20 py-2`} maxLength={300} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            </label>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 text-sm font-semibold">Administrator account</legend>
            <label className="space-y-1 text-sm">
              <span>Full name</span>
              <input className={inputClassName} required minLength={2} maxLength={100} value={form.adminName} onChange={(event) => setForm({ ...form, adminName: event.target.value })} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Email</span>
              <input className={inputClassName} type="email" required maxLength={254} value={form.adminEmail} onChange={(event) => setForm({ ...form, adminEmail: event.target.value })} />
            </label>
            <label className="space-y-1 text-sm sm:col-span-2">
              <span>Password (at least 6 characters)</span>
              <input className={inputClassName} type="password" autoComplete="new-password" required minLength={6} maxLength={128} value={form.adminPassword} onChange={(event) => setForm({ ...form, adminPassword: event.target.value })} />
            </label>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-semibold">Choose a plan</legend>
            <div className="grid gap-3 md:grid-cols-2">
              {plans.data.data.filter((plan) => plan.isActive).map((plan) => (
                <label key={plan._id} className={`cursor-pointer rounded-xl border p-4 ${form.planId === plan._id ? "border-primary ring-2 ring-primary/15" : ""}`}>
                  <input className="sr-only" type="radio" name="planId" required value={plan._id} checked={form.planId === plan._id} onChange={() => setForm({ ...form, planId: plan._id })} />
                  <span className="font-semibold">{plan.name}</span>
                  <span className="mt-1 block text-sm">{formatMoney(plan.priceInMinor, plan.currency)} / {plan.billingInterval.toLowerCase()}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{plan.description}</span>
                </label>
              ))}
            </div>
            {!plans.data.data.some((plan) => plan.isActive) && (
              <p className="text-sm text-destructive">No active plans are currently available.</p>
            )}
          </fieldset>

          <button className={buttonClassName} type="submit" disabled={onboarding.isPending || !plans.data.data.some((plan) => plan.isActive)}>
            {onboarding.isPending ? "Creating workspace..." : "Create workspace"}
          </button>
        </form>
      )}
    </div>
  );
}
