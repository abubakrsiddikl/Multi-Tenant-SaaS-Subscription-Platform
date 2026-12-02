"use client";

import { useQuery } from "@tanstack/react-query";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IPlatformOverview } from "@/types/saas.type";
import {
  DataTable,
  ErrorState,
  formatDate,
  formatMoney,
  LoadingState,
  PageHeading,
  StatCard,
  StatusBadge,
} from "./shared";

export function PlatformDashboard() {
  const overview = useQuery({
    queryKey: queryKeys.platformOverview,
    queryFn: () => backendRequest<IPlatformOverview>("dashboard/platform"),
  });

  if (overview.isPending) {
    return <LoadingState label="Loading platform overview..." />;
  }
  if (overview.isError) {
    return <ErrorState message={overview.error.message} />;
  }

  const data = overview.data.data;
  return (
    <>
      <PageHeading
        title="Platform overview"
        description="Monitor organizations, subscriptions, and payment activity."
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Organizations" value={data.organizations.total} />
        <StatCard label="Subscriptions" value={data.subscriptions.total} />
        <StatCard label="Payments" value={data.payments.total} />
        <StatCard label="Transactions" value={data.transactions.total} />
      </div>
      <div className="mb-8 grid gap-6 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Recent payments</h2>
          <DataTable
            rows={data.recentPayments}
            columns={[
              {
                key: "organization",
                label: "Organization",
                render: (row) =>
                  typeof row.organizationId === "object"
                    ? row.organizationId.name
                    : "Organization",
              },
              {
                key: "amount",
                label: "Amount",
                render: (row) => formatMoney(row.amountInMinor, row.currency),
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <StatusBadge value={row.status} />,
              },
              {
                key: "created",
                label: "Date",
                render: (row) => formatDate(row.createdAt),
              },
            ]}
          />
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold">Recent transactions</h2>
          <DataTable
            rows={data.recentTransactions}
            columns={[
              {
                key: "organization",
                label: "Organization",
                render: (row) =>
                  typeof row.organizationId === "object"
                    ? row.organizationId.name
                    : "Organization",
              },
              {
                key: "amount",
                label: "Amount",
                render: (row) => formatMoney(row.amountInMinor, row.currency),
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <StatusBadge value={row.status} />,
              },
              {
                key: "date",
                label: "Date",
                render: (row) => formatDate(row.occurredAt),
              },
            ]}
          />
        </section>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <StatusSummary title="Organizations by status" rows={data.organizations.byStatus} />
        <StatusSummary title="Payments by status" rows={data.payments.byStatus} />
      </div>
    </>
  );
}

function StatusSummary({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ _id: string; count: number }>;
}) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      <div className="space-y-3">
        {rows.length ? (
          rows.map((row) => (
            <div className="flex items-center justify-between gap-3" key={row._id}>
              <StatusBadge value={row._id} />
              <span className="font-medium">{row.count}</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No records yet.</p>
        )}
      </div>
    </section>
  );
}

export function OrganizationDashboard() {
  const overview = useQuery({
    queryKey: queryKeys.organizationOverview,
    queryFn: () =>
      backendRequest<import("@/types/saas.type").IOrganizationOverview>(
        "dashboard/organization",
      ),
  });

  if (overview.isPending) {
    return <LoadingState label="Loading organization overview..." />;
  }
  if (overview.isError) {
    return <ErrorState message={overview.error.message} />;
  }

  const data = overview.data.data;
  return (
    <>
      <PageHeading
        title={`Welcome to ${data.organization.name}`}
        description="A snapshot of your workspace and subscription."
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Members" value={data.members.total} />
        <StatCard label="Payments" value={data.payments.total} />
        <StatCard label="Transactions" value={data.transactions.total} />
        <StatCard
          label="Subscription"
          value={data.currentSubscription?.status ?? "None"}
          detail={
            typeof data.currentSubscription?.planId === "object"
              ? data.currentSubscription.planId.name
              : undefined
          }
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Recent payments</h2>
          <DataTable
            rows={data.recentPayments}
            columns={[
              {
                key: "amount",
                label: "Amount",
                render: (row) => formatMoney(row.amountInMinor, row.currency),
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <StatusBadge value={row.status} />,
              },
              {
                key: "created",
                label: "Date",
                render: (row) => formatDate(row.createdAt),
              },
            ]}
          />
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold">Recent transactions</h2>
          <DataTable
            rows={data.recentTransactions}
            columns={[
              {
                key: "type",
                label: "Type",
                render: (row) => row.type.replaceAll("_", " "),
              },
              {
                key: "amount",
                label: "Amount",
                render: (row) => formatMoney(row.amountInMinor, row.currency),
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <StatusBadge value={row.status} />,
              },
            ]}
          />
        </section>
      </div>
    </>
  );
}
