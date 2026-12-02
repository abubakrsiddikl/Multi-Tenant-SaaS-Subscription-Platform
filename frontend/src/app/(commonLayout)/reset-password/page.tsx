import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/modules/Auth/ResetPasswordForm";

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; token?: string }>;
}) {
  return (
    <section className="mx-auto max-w-lg px-5 py-12 sm:px-8">
      <Suspense fallback={<div className="rounded-2xl border bg-card p-8 text-sm text-muted-foreground">Loading reset form...</div>}>
        <ResetPasswordRoute searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ResetPasswordRoute({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; token?: string }>;
}) {
  const { id = "", token = "" } = await searchParams;
  return <ResetPasswordForm userId={id} token={token} />;
}
