# SaaS Platform frontend

Next.js App Router frontend for the multi-tenant subscription platform.

## Development

Install dependencies and run the frontend from this directory:

```bash
pnpm install
pnpm dev
```

Configure `NEXT_PUBLIC_BASE_URL` to the backend API root (for example,
`http://localhost:5000/api/v1`). Configure `JWT_ACCESS_SECRET` on the frontend
server to match the backend secret; it is used by the route guard to validate
the HttpOnly access-token cookie. The backend must allow the frontend origin
through CORS and credentials.

## Application structure

- Public onboarding and account forms live under `src/app/(commonLayout)`.
- Platform-admin pages live under `src/app/(dashboardLayout)/admin/dashboard`.
- Organization-admin pages live under
  `src/app/(dashboardLayout)/organization/dashboard`.
- Client data requests use TanStack Query and call the backend API directly.
  Requests include credentials so the backend's HttpOnly access-token cookie
  is sent.

Run `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` to validate changes.
