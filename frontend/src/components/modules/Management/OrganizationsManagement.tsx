"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IOrganization, OrganizationStatus } from "@/types/saas.type";
import {
  DataTable,
  ErrorState,
  inputClassName,
  LoadingState,
  PageHeading,
  StatusBadge,
} from "./shared";

const statuses: OrganizationStatus[] = [
  "PENDING",
  "TRIAL",
  "ACTIVE",
  "SUSPENDED",
  "CANCELLED",
];

export function OrganizationsManagement() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const queryClient = useQueryClient();
  const query = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: "50" });
    if (search.trim()) params.set("searchTerm", search.trim());
    if (status) params.set("status", status);
    return params.toString();
  }, [search, status]);
  const organizations = useQuery({
    queryKey: queryKeys.organizations(query),
    queryFn: () =>
      backendRequest<IOrganization[]>(`organizations?${query}`),
  });
  const updateStatus = useMutation({
    mutationFn: ({
      id,
      nextStatus,
    }: {
      id: string;
      nextStatus: OrganizationStatus;
    }) =>
      backendRequest<IOrganization>(`organizations/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["organizations"] }),
  });

  return (
    <>
      <PageHeading
        title="Organizations"
        description="Review and manage tenant organizations."
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <input
          className={inputClassName}
          aria-label="Search organizations"
          placeholder="Search name or email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className={inputClassName}
          aria-label="Filter by organization status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      {organizations.isPending ? (
        <LoadingState />
      ) : organizations.isError ? (
        <ErrorState message={organizations.error.message} />
      ) : (
        <DataTable
          rows={organizations.data.data}
          columns={[
            { key: "name", label: "Organization", render: (row) => row.name },
            { key: "contact", label: "Contact", render: (row) => row.contactEmail },
            { key: "billing", label: "Billing email", render: (row) => row.billingEmail },
            { key: "status", label: "Status", render: (row) => <StatusBadge value={row.status} /> },
            {
              key: "actions",
              label: "Change status",
              render: (row) => (
                <select
                  className="h-9 rounded-md border bg-background px-2 text-xs"
                  aria-label={`Set ${row.name} status`}
                  value={row.status}
                  disabled={updateStatus.isPending}
                  onChange={(event) =>
                    updateStatus.mutate({
                      id: row._id,
                      nextStatus: event.target.value as OrganizationStatus,
                    })
                  }
                >
                  {statuses.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              ),
            },
          ]}
        />
      )}
      {updateStatus.isError && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {updateStatus.error.message}
        </p>
      )}
    </>
  );
}
