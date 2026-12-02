import Link from "next/link";
import { ArrowRight, Building2, ShieldCheck, Users } from "lucide-react";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
      <section className="grid items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" />
            One platform for every workspace
          </span>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
            Subscription management built for growing teams.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
            Create an organization, invite your team, and manage plans and billing from one secure workspace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground" href="/register">
              Get started <ArrowRight className="size-4" />
            </Link>
            <Link className="inline-flex h-11 items-center rounded-lg border px-5 text-sm font-medium hover:bg-muted" href="/login">
              Sign in
            </Link>
          </div>
        </div>
        <div className="grid gap-4">
          {[
            { icon: Building2, title: "Organization workspace", text: "Manage your team, company details, and subscription." },
            { icon: Users, title: "Team access", text: "Invite teammates and assign organization roles." },
            { icon: ShieldCheck, title: "Platform controls", text: "Review tenant health, plans, payments, and transactions." },
          ].map(({ icon: Icon, title, text }) => (
            <div className="rounded-2xl border bg-card p-5 shadow-sm" key={title}>
              <Icon className="size-5 text-primary" />
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
