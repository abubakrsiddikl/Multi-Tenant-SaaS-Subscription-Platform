"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IPlan, ISubscription } from "@/types/saas.type";
import {
  buttonClassName,
  ErrorState,
  formatDate,
  formatMoney,
  LoadingState,
  PageHeading,
  secondaryButtonClassName,
  StatusBadge,
  StatusBanner,
} from "./shared";

export function BillingManagement() {
  const [selectedPlan, setSelectedPlan] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const queryClient = useQueryClient();
  const subscription = useQuery({
    queryKey: queryKeys.subscription,
    queryFn: () => backendRequest<ISubscription>("subscriptions/current"),
    retry: (count, error) =>
      !(error instanceof Error && "statusCode" in error && error.statusCode === 404) && count < 2,
  });
  const plans = useQuery({
    queryKey: queryKeys.plans("active"),
    queryFn: () => backendRequest<IPlan[]>("plans?page=1&limit=100"),
  });
  const checkout = useMutation({
    mutationFn: () =>
      backendRequest<{ checkoutUrl: string; checkoutSessionId: string }>(
        "subscriptions/checkout",
        { method: "POST", body: JSON.stringify({ planId: selectedPlan }) },
      ),
    onSuccess: ({ data }) => window.location.assign(data.checkoutUrl),
    onError: (error) => setErrorMessage(error.message),
  });
  const changePlan = useMutation({
    mutationFn: () =>
      backendRequest<ISubscription>("subscriptions/plan", {
        method: "PATCH",
        body: JSON.stringify({ planId: selectedPlan }),
      }),
    onSuccess: async () => {
      setMessage("Plan change requested. Payment status will update after Stripe confirms it.");
      setErrorMessage("");
      await queryClient.invalidateQueries({ queryKey: queryKeys.subscription });
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizationOverview });
    },
    onError: (error) => setErrorMessage(error.message),
  });
  const cancel = useMutation({
    mutationFn: () => backendRequest<ISubscription>("subscriptions/cancel", { method: "POST" }),
    onSuccess: async () => {
      setMessage("Subscription cancellation requested.");
      setErrorMessage("");
      await queryClient.invalidateQueries({ queryKey: queryKeys.subscription });
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizationOverview });
    },
    onError: (error) => setErrorMessage(error.message),
  });

  const current = subscription.data?.data;
  const currentPlan = typeof current?.planId === "object" ? current.planId : undefined;
  const availablePlans = plans.data?.data.filter((plan) => plan.isActive) ?? [];
  const canChangePlan = current?.status === "ACTIVE" && !current.cancelAtPeriodEnd;
  const canStartCheckout =
    !current || current.status === "PENDING" || current.status === "FAILED";

  return (
    <>
      <PageHeading
        title="Subscription & billing"
        description="Review your current plan, choose an upgrade, or cancel renewal."
      />
      <StatusBanner error={errorMessage} success={message} />
      {subscription.isPending ? (
        <LoadingState label="Loading subscription..." />
      ) : subscription.isError && !("statusCode" in subscription.error && subscription.error.statusCode === 404) ? (
        <ErrorState message={subscription.error.message} />
      ) : (
        <section className="mb-8 rounded-xl border bg-card p-5">
          <h2 className="mb-4 font-semibold">Current subscription</h2>
          {current ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div><p className="text-sm text-muted-foreground">Plan</p><p className="mt-1 font-medium">{currentPlan?.name ?? "Current plan"}</p></div>
              <div><p className="text-sm text-muted-foreground">Status</p><div className="mt-1"><StatusBadge value={current.status} /></div></div>
              <div><p className="text-sm text-muted-foreground">Period ends</p><p className="mt-1 font-medium">{formatDate(current.currentPeriodEnd)}</p></div>
              <div><p className="text-sm text-muted-foreground">Renewal</p><p className="mt-1 font-medium">{current.cancelAtPeriodEnd ? "Cancels at period end" : "Automatic"}</p></div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No current subscription is available. Select a plan below to continue checkout.</p>
          )}
          {current && !current.cancelAtPeriodEnd && (
            <button
              className="mt-5 h-9 rounded-md border border-destructive/30 px-3 text-sm text-destructive hover:bg-destructive/5 disabled:opacity-50"
              type="button"
              disabled={cancel.isPending}
              onClick={() => {
                if (window.confirm("Cancel the subscription renewal?")) cancel.mutate();
              }}
            >
              {cancel.isPending ? "Submitting..." : "Cancel renewal"}
            </button>
          )}
        </section>
      )}

      <h2 className="mb-3 text-lg font-semibold">Available plans</h2>
      {plans.isPending ? (
        <LoadingState />
      ) : plans.isError ? (
        <ErrorState message={plans.error.message} />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {availablePlans.map((plan) => (
              <button
                type="button"
                key={plan._id}
                onClick={() => setSelectedPlan(plan._id)}
                className={`rounded-xl border bg-card p-5 text-left transition ${
                  selectedPlan === plan._id ? "border-primary ring-2 ring-primary/15" : "hover:border-primary/40"
                }`}
              >
                <span className="font-semibold">{plan.name}</span>
                <span className="mt-2 block text-2xl font-semibold">{formatMoney(plan.priceInMinor, plan.currency)}<span className="text-sm font-normal text-muted-foreground"> / {plan.billingInterval.toLowerCase()}</span></span>
                <span className="mt-2 block text-sm text-muted-foreground">{plan.description}</span>
                <span className="mt-4 block text-xs text-muted-foreground">
                  {plan.limits?.members ? `Up to ${plan.limits.members} members` : "Unlimited members"}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            {canChangePlan ? (
              <button className={buttonClassName} type="button" disabled={!selectedPlan || !canChangePlan || changePlan.isPending} onClick={() => changePlan.mutate()}>
                {changePlan.isPending ? "Updating..." : "Change plan"}
              </button>
            ) : canStartCheckout ? (
              <button className={buttonClassName} type="button" disabled={!selectedPlan || checkout.isPending} onClick={() => checkout.mutate()}>
                {checkout.isPending ? "Starting checkout..." : "Continue to checkout"}
              </button>
            ) : null}
            {selectedPlan && (
              <button className={secondaryButtonClassName} type="button" onClick={() => setSelectedPlan("")}>
                Clear selection
              </button>
            )}
          </div>
          {current && !canChangePlan && !canStartCheckout && (
            <p className="mt-3 text-sm text-muted-foreground">
              Plan changes are available only for active subscriptions that are not scheduled to cancel.
            </p>
          )}
        </>
      )}
    </>
  );
}
