import Link from "next/link";

export default function BillingSuccessPage() {
  return (
    <section className="mx-auto max-w-xl px-5 py-20 text-center">
      <h1 className="text-3xl font-semibold">Checkout completed</h1>
      <p className="mt-3 text-muted-foreground">
        Stripe is confirming your subscription. Your billing page will update shortly.
      </p>
      <Link className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href="/organization/dashboard/billing">
        Return to billing
      </Link>
    </section>
  );
}
