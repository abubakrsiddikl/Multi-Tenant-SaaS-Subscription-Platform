"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { backendRequest, queryKeys } from "@/services/query-api";
import type {
  IPaginatedResponse,
  ITransaction,
  TransactionStatus,
  TransactionType,
} from "@/types/saas.type";
import {
  DataTable,
  ErrorState,
  formatDate,
  formatMoney,
  inputClassName,
  LoadingState,
  PageHeading,
  StatusBadge,
} from "./shared";

const statuses: TransactionStatus[] = ["PENDING", "SUCCESS", "FAILED", "REFUNDED", "ROLLED_BACK"];
const types: TransactionType[] = [
  "SUBSCRIPTION_PAYMENT",
  "SUBSCRIPTION_UPGRADE",
  "SUBSCRIPTION_DOWNGRADE",
  "SUBSCRIPTION_REFUND",
];

export function TransactionsManagement({ platform }: { platform: boolean }) {
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const query = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: "50" });
    if (status) params.set("status", status);
    if (type) params.set("type", type);
    return params.toString();
  }, [status, type]);
  const endpoint = platform ? `transactions/platform?${query}` : `transactions?${query}`;
  const transactions = useQuery({
    queryKey: queryKeys.transactions(query, platform),
    queryFn: () =>
      backendRequest<ITransaction[] | IPaginatedResponse<ITransaction>>(
        endpoint,
      ),
  });
  const transactionResult = transactions.data?.data;
  const transactionRows = Array.isArray(transactionResult)
    ? transactionResult
    : transactionResult?.data ?? [];

  return (
    <>
      <PageHeading
        title={platform ? "Platform transactions" : "Transactions"}
        description="Browse subscription payment and plan change transactions."
      />
      <div className="mb-4 grid max-w-2xl gap-3 sm:grid-cols-2">
        <select className={inputClassName} aria-label="Filter transactions by status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select className={inputClassName} aria-label="Filter transactions by type" value={type} onChange={(event) => setType(event.target.value)}>
          <option value="">All types</option>
          {types.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
        </select>
      </div>
      {transactions.isPending ? (
        <LoadingState />
      ) : transactions.isError ? (
        <ErrorState message={transactions.error.message} />
      ) : (
        <DataTable
          rows={transactionRows}
          columns={[
            ...(platform ? [{
              key: "organization",
              label: "Organization",
              render: (row: ITransaction) => typeof row.organizationId === "object" ? row.organizationId.name : "—",
            }] : []),
            { key: "type", label: "Type", render: (row) => row.type.replaceAll("_", " ") },
            { key: "amount", label: "Amount", render: (row) => formatMoney(row.amountInMinor, row.currency) },
            { key: "status", label: "Status", render: (row) => <StatusBadge value={row.status} /> },
            { key: "occurred", label: "Date", render: (row) => formatDate(row.occurredAt) },
            { key: "description", label: "Description", render: (row) => row.description ?? "—" },
          ]}
        />
      )}
    </>
  );
}
