import Link from "next/link";

export default function Navbar() {
  return (
    <header className="border-b bg-background/90">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8" aria-label="Main navigation">
        <Link className="font-semibold tracking-tight" href="/">
          SaaS Platform
        </Link>
        <div className="flex items-center gap-3">
          <Link className="text-sm text-muted-foreground hover:text-foreground" href="/login">
            Sign in
          </Link>
          <Link className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href="/register">
            Create workspace
          </Link>
        </div>
      </nav>
    </header>
  );
}
