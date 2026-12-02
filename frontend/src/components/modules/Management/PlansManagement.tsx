"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IPlan } from "@/types/saas.type";
import {
  buttonClassName,
  DataTable,
  ErrorState,
  formatMoney,
  inputClassName,
  LoadingState,
  PageHeading,
  secondaryButtonClassName,
  StatusBanner,
} from "./shared";

const plansQuery = "page=1&limit=100";
const emptyForm = {
  name: "",
  code: "",
  description: "",
  price: "",
  currency: "USD",
  billingInterval: "MONTHLY" as "MONTHLY" | "YEARLY",
  intervalCount: "1",
  memberLimit: "",
  stripePriceId: "",
  features: "",
  isActive: true,
};

export function PlansManagement() {
  const [form, setForm] = useState(emptyForm);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const queryClient = useQueryClient();
  const plans = useQuery({
    queryKey: queryKeys.plans(plansQuery),
    queryFn: () => backendRequest<IPlan[]>(`plans?${plansQuery}`),
  });
  const savePlan = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string | null;
      payload: Record<string, unknown>;
    }) =>
      backendRequest<IPlan>(id ? `plans/${id}` : "plans", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: async (_result, variables) => {
      setForm(emptyForm);
      setEditingPlanId(null);
      setSuccessMessage(variables.id ? "Plan updated." : "Plan created.");
      setErrorMessage("");
      await queryClient.invalidateQueries({ queryKey: ["plans"] });
    },
    onError: (error) => {
      setErrorMessage(error.message);
      setSuccessMessage("");
    },
  });
  const disablePlan = useMutation({
    mutationFn: (id: string) =>
      backendRequest<IPlan>(`plans/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["plans"] }),
  });

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const price = Number(form.price);
    const intervalCount = Number(form.intervalCount);
    const memberLimit = form.memberLimit ? Number(form.memberLimit) : undefined;
    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(intervalCount) ||
      intervalCount < 1 ||
      intervalCount > 36
    ) {
      setErrorMessage("Enter a valid price and billing interval.");
      return;
    }

    savePlan.mutate({
      id: editingPlanId,
      payload: {
        name: form.name,
        code: form.code,
        description: form.description,
        priceInMinor: Math.round(price * 100),
        currency: form.currency.toUpperCase(),
        billingInterval: form.billingInterval,
        intervalCount,
        features: form.features
          .split("\n")
          .map((feature) => feature.trim())
          .filter(Boolean),
        limits: memberLimit ? { members: memberLimit } : {},
        stripePriceId: form.stripePriceId,
        isActive: form.isActive,
      },
    });
  };

  return (
    <>
      <PageHeading
        title="Plans"
        description="Create plans that organizations can select during onboarding."
      />
      <div className="mb-8 rounded-xl border bg-card p-5">
        <h2 className="mb-4 font-semibold">{editingPlanId ? "Edit plan" : "Create a plan"}</h2>
        <StatusBanner error={errorMessage} success={successMessage} />
        <form className="grid gap-4 md:grid-cols-2" onSubmit={submit}>
          <label className="space-y-1 text-sm">
            <span>Plan name</span>
            <input className={inputClassName} required minLength={2} maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Code</span>
            <input className={inputClassName} required pattern="[a-z0-9-]+" maxLength={60} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toLowerCase() })} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Price per interval</span>
            <input className={inputClassName} required type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Currency</span>
            <input className={inputClassName} required minLength={3} maxLength={3} value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Billing interval</span>
            <select className={inputClassName} value={form.billingInterval} onChange={(event) => setForm({ ...form, billingInterval: event.target.value as typeof form.billingInterval })}>
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span>Interval count (1–36)</span>
            <input className={inputClassName} required type="number" min="1" max="36" value={form.intervalCount} onChange={(event) => setForm({ ...form, intervalCount: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Member limit</span>
            <input className={inputClassName} type="number" min="1" value={form.memberLimit} onChange={(event) => setForm({ ...form, memberLimit: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Stripe price ID</span>
            <input className={inputClassName} value={form.stripePriceId} onChange={(event) => setForm({ ...form, stripePriceId: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm md:col-span-2">
            <span>Description</span>
            <textarea className={`${inputClassName} min-h-20 py-2`} maxLength={500} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm md:col-span-2">
            <span>Features (one per line)</span>
            <textarea className={`${inputClassName} min-h-24 py-2`} value={form.features} onChange={(event) => setForm({ ...form, features: event.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
            Plan is active and available for new subscriptions
          </label>
          <div className="md:col-span-2">
            <button className={buttonClassName} type="submit" disabled={savePlan.isPending}>
              {savePlan.isPending ? "Saving..." : editingPlanId ? "Save changes" : "Create plan"}
            </button>
            {editingPlanId && (
              <button
                className={`${secondaryButtonClassName} ml-2`}
                type="button"
                onClick={() => {
                  setEditingPlanId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Existing plans</h2>
      {plans.isPending ? (
        <LoadingState />
      ) : plans.isError ? (
        <ErrorState message={plans.error.message} />
      ) : (
        <DataTable
          rows={plans.data.data}
          columns={[
            { key: "name", label: "Plan", render: (row) => <><strong>{row.name}</strong><br /><span className="text-xs text-muted-foreground">{row.code}</span></> },
            { key: "price", label: "Price", render: (row) => `${formatMoney(row.priceInMinor, row.currency)} / ${row.billingInterval.toLowerCase()}` },
            { key: "limit", label: "Members", render: (row) => row.limits?.members ?? "Unlimited" },
            { key: "active", label: "Status", render: (row) => row.isActive ? "Active" : "Disabled" },
            {
              key: "actions",
              label: "Actions",
              render: (row) => (
                <div className="flex items-center gap-2">
                  <button
                    className={secondaryButtonClassName}
                    type="button"
                    onClick={() => {
                      setEditingPlanId(row._id);
                      setErrorMessage("");
                      setSuccessMessage("");
                      setForm({
                        name: row.name,
                        code: row.code,
                        description: row.description ?? "",
                        price: (row.priceInMinor / 100).toFixed(2),
                        currency: row.currency,
                        billingInterval: row.billingInterval,
                        intervalCount: String(row.intervalCount),
                        memberLimit: row.limits?.members ? String(row.limits.members) : "",
                        stripePriceId: row.stripePriceId ?? "",
                        features: row.features.join("\n"),
                        isActive: row.isActive,
                      });
                    }}
                  >
                    Edit
                  </button>
                  {row.isActive && (
                    <button className={secondaryButtonClassName} type="button" disabled={disablePlan.isPending} onClick={() => disablePlan.mutate(row._id)}>
                      Disable
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
      {savePlan.isError && <p role="alert" className="mt-3 text-sm text-destructive">{savePlan.error.message}</p>}
      {disablePlan.isError && <p role="alert" className="mt-3 text-sm text-destructive">{disablePlan.error.message}</p>}
    </>
  );
}
