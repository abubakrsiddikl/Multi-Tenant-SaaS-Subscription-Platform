"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { backendRequest, queryKeys } from "@/services/query-api";
import type {
  IPaginatedResponse,
  IPayment,
  PaymentStatus,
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

const paymentStatuses: PaymentStatus[] = ["PENDING", "SUCCESS", "FAILED", "REFUNDED"];

export function PaymentsManagement({ platform }: { platform: boolean }) {
  const [status, setStatus] = useState("");
  const [invoiceLinks, setInvoiceLinks] = useState<Record<string, string>>({});
  const query = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: "50" });
    if (status) params.set("status", status);
    return params.toString();
  }, [status]);
  const endpoint = platform ? `payments/platform?${query}` : `payments/history?${query}`;
  const payments = useQuery({
    queryKey: queryKeys.payments(query, platform),
    queryFn: () =>
      backendRequest<IPayment[] | IPaginatedResponse<IPayment>>(endpoint),
  });
  const paymentResult = payments.data?.data;
  const paymentRows = Array.isArray(paymentResult)
    ? paymentResult
    : paymentResult?.data ?? [];
  const fetchInvoice = useMutation({
    mutationFn: (paymentId: string) =>
      backendRequest<{
        hostedInvoiceUrl?: string | null;
        invoicePdf?: string | null;
      }>(`payments/${paymentId}/invoice`),
    onSuccess: ({ data }, paymentId) => {
      const url = data.hostedInvoiceUrl ?? data.invoicePdf;
      if (url) {
        setInvoiceLinks((previous) => ({ ...previous, [paymentId]: url }));
      }
    },
  });

  return (
    <>
      <PageHeading
        title={platform ? "Platform payments" : "Payment history"}
        description="Review payment status, amounts, and invoice records."
      />
      <div className="mb-4 max-w-xs">
        <select
          className={inputClassName}
          aria-label="Filter payments by status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {paymentStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      {payments.isPending ? (
        <LoadingState />
      ) : payments.isError ? (
        <ErrorState message={payments.error.message} />
      ) : (
        <DataTable
          rows={paymentRows}
          columns={[
            ...(platform ? [{
              key: "organization",
              label: "Organization",
              render: (row: IPayment) => typeof row.organizationId === "object" ? row.organizationId.name : "—",
            }] : []),
            {
              key: "plan",
              label: "Plan",
              render: (row) => typeof row.planId === "object" ? row.planId.name : "—",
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
              key: "paid",
              label: "Paid",
              render: (row) => formatDate(row.paidAt),
            },
            {
              key: "invoice",
              label: "Invoice",
              render: (row) => {
                const invoiceUrl = row.invoiceUrl ?? invoiceLinks[row._id];
                if (invoiceUrl) {
                  return (
                  <a className="text-primary underline-offset-4 hover:underline" href={invoiceUrl} target="_blank" rel="noreferrer">
                    View invoice
                  </a>
                  );
                }
                if (!platform && row.status === "SUCCESS") {
                  return (
                    <button
                      className="text-primary underline-offset-4 hover:underline disabled:opacity-50"
                      type="button"
                      disabled={fetchInvoice.isPending}
                      onClick={() => fetchInvoice.mutate(row._id)}
                    >
                      {fetchInvoice.isPending ? "Loading..." : "Get invoice"}
                    </button>
                  );
                }
                return "—";
              },
            },
          ]}
        />
      )}
      {fetchInvoice.isError && <p role="alert" className="mt-3 text-sm text-destructive">{fetchInvoice.error.message}</p>}
    </>
  );
}
