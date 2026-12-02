import { Suspense } from "react";
import { InvitationAcceptForm } from "@/components/modules/Auth/InvitationAcceptForm";

export default function AcceptInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <section className="mx-auto max-w-lg px-5 py-12 sm:px-8">
      <Suspense fallback={<div className="rounded-2xl border bg-card p-8 text-sm text-muted-foreground">Loading invitation...</div>}>
        <InvitationAcceptRoute searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function InvitationAcceptRoute({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  return <InvitationAcceptForm token={token} />;
}
