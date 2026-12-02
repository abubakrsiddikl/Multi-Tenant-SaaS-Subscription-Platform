# Multi-Tenant SaaS Subscription Platform — Frontend

Live demo: <https://frontend-multi-tent-subscription.vercel.app>

The frontend is the customer and administration UI for a multi-tenant SaaS
subscription platform. It communicates with the Express API; payment status,
tenant authorization, and subscription activation are enforced by the backend.

## Architecture

- **Next.js App Router** organizes public pages and authenticated dashboards.
  Public account, onboarding, and billing-result pages are under
  `src/app/(commonLayout)`. Platform-admin and organization-admin dashboards
  are under `src/app/(dashboardLayout)`.
- **TanStack Query** manages browser-side API queries, mutations, loading/error
  states, and cache invalidation. `src/services/query-api.ts` centralizes the
  API envelope and request handling.
- The browser calls the same-origin
  `src/app/api/backend/[...path]` route. That Next.js server route forwards
  requests to `NEXT_PUBLIC_BASE_URL` and attaches the HttpOnly access token as
  a Bearer token. In local development the default API root is
  `http://localhost:5000/api/v1`.
- `src/proxy.ts` verifies the access-token cookie and performs role-aware
  navigation. This is a user-experience guard; the backend remains the
  authorization boundary.
- Shared UI uses React, TypeScript, Tailwind CSS, Base UI, and Lucide icons.
  Zod schemas are used for input validation where applicable.

## Technology choices

| Area | Choice |
| --- | --- |
| Web framework | Next.js 16 App Router |
| UI | React 19, TypeScript, Tailwind CSS 4, Base UI |
| Server state | TanStack Query |
| Validation | Zod |
| Icons | Lucide React |
| Backend/API | Node.js, Express, TypeScript |
| Persistence | MongoDB with Mongoose |
| Payments | Stripe Checkout and signed webhooks |

## Database design

The frontend does not access MongoDB. The backend stores the following
Mongoose collections and references:

- `Organization` stores contact and billing details plus the organization
  lifecycle status.
- `User` stores account details, a role, and an `organizationId` reference for
  organization users. Platform admins do not belong to an organization.
- `Plan` stores price in minor currency units, currency, billing interval,
  limits, features, and the Stripe Price ID.
- `Subscription` references an organization and plan, tracks lifecycle and
  billing periods, and has a partial unique index allowing at most one current
  subscription per organization.
- `Payment` references an organization, subscription, and plan; it stores
  amount, status, invoice details, and Stripe identifiers.
- `Transaction` records payment-related events and references the organization
  and, when available, a payment.
- `WebhookEvent` records Stripe event IDs, processing status, and failures.
  `Invitation` stores organization membership invitations.

The models use MongoDB ObjectId references, status enums, timestamps, and
indexes for tenant lookups and external Stripe IDs.

## Multi-tenant approach

Roles are `PLATFORM_ADMIN`, `ORG_ADMIN`, and `ORG_MEMBER`. Organization users
are associated with an `organizationId`; backend middleware derives the
authenticated actor from the verified JWT, and organization services scope
queries and mutations to that actor's organization. A client-supplied
organization ID is not a substitute for backend authorization. Platform
administrators use platform-wide endpoints, while organization users see
organization-scoped dashboards and billing.

## Authentication strategy

The frontend submits credentials to `POST /auth/login` through the same-origin
Next.js API route. The route stores the returned access token in a frontend
origin HttpOnly cookie and does not return the token to browser JavaScript.
`src/proxy.ts` verifies the cookie using the server-only `JWT_ACCESS_SECRET`
and maps the user's role to the appropriate dashboard. Never prefix this secret
with `NEXT_PUBLIC_`.

The backend CORS origin must match the frontend origin for backend callbacks
and other cross-origin integrations. For production, configure HTTPS and
cookie settings. The frontend route guard is not a replacement for backend
authorization.

## Registration and payment flow

1. Organization onboarding submits the organization, admin, and selected plan
   to `POST /organizations/onboarding`. The backend creates the organization,
   admin, and subscription in `PENDING` state.
2. The admin signs in and starts checkout from billing using
   `POST /subscriptions/checkout`. The backend validates the configured Stripe
   Price against the plan and returns a Stripe Checkout URL.
3. The browser redirects to Stripe Checkout. A success or cancel redirect is
   only a navigation result; it does not activate a subscription.
4. The backend verifies Stripe webhook signatures and updates payment,
   subscription, organization, and transaction records. Only the server-side
   webhook can confirm payment and activate an organization.
5. The frontend displays payment and subscription statuses returned by the
   API. Pending or abandoned onboarding remains pending; users can retry
   checkout from billing.

Ongoing plan changes use the backend subscription endpoint and Stripe
proration. The organization dashboard includes payment history, invoice links,
transaction history, and subscription status.

## Transactions, idempotency, and rollback

- Stripe webhook event IDs have a unique index. Already-processed events are
  acknowledged as duplicates instead of applying their database changes again.
- Webhook updates run in a MongoDB transaction so related payment,
  subscription, organization, transaction, and webhook-event changes commit
  together. If processing fails, those database writes roll back and the event
  is marked failed for investigation/retry.
- Invoice transactions are upserted by Stripe's provider transaction ID, which
  has a unique index. Checkout sessions are reused when still open or expired
  when replaced; checkout creation failures mark the payment failed.
- MongoDB transactions require a replica set (including for local development).
  Stripe itself is an external system, so its actions are reconciled through
  webhook events rather than a distributed database transaction.

## Security notes

- Keep `.env`, `.env.local`, Stripe keys, SMTP credentials, JWT secrets, and
  demo passwords out of version control and public documentation.
- Access tokens are stored in HttpOnly cookies; API requests use credentialed
  CORS. Configure `FRONTEND_URL` to the exact deployed frontend origin.
- Stripe webhook signatures are verified server-side. The backend validates
  Stripe prices and payment status; never trust a success URL or browser state
  as proof of payment.
- Backend role checks and organization scoping protect data. Hiding a button or
  route in the frontend is not an authorization control.
- The login page's demo-account buttons fill only the public demo email. The
  demo password is deliberately not included in the frontend bundle or this
  README; configure it privately with `DEMO_SEED_PASSWORD`.

## Using the demo

Open the [live demo](https://frontend-multi-tent-subscription.vercel.app) and
select a role button on the login form to fill its email:

- `platform-admin@seed.local`
- `org-admin@seed.local`
- `org-member@seed.local`

Enter the demo password supplied through the deployment's private configuration.
The demo accounts must be seeded and enabled on the backend.

## Run locally

Prerequisites: Node.js 20.9 or later, pnpm, MongoDB running as a replica set,
and (for payment testing) a Stripe test-mode account and Stripe CLI.

### Backend

From the repository root, copy `backend/.env.example` to `backend/.env`, fill
in the required values, then run:

```powershell
Set-Location backend
pnpm install
pnpm dev
```

Configure MongoDB's `DB_URL` to use your replica-set name, for example
`mongodb://127.0.0.1:27017/howladar_prokasoni?replicaSet=rs0`.

### Frontend

Create `frontend/.env.local` with the backend URL and the same private JWT
access secret used by the backend:

```dotenv
NEXT_PUBLIC_BASE_URL=http://localhost:5000/api/v1
JWT_ACCESS_SECRET=<same-private-value-as-backend>
```

Then run in a separate terminal:

```powershell
Set-Location frontend
pnpm install
pnpm dev
```

The frontend is available at `http://localhost:3000`. Set the backend
`FRONTEND_URL` to that exact origin for CORS and Stripe return URLs.

### Stripe webhooks and demo seed

Use Stripe test-mode credentials. Set `STRIPE_SECRET_KEY` and
`STRIPE_WEBHOOK_SECRET` in the backend environment, and assign a valid Stripe
Price ID to each plan. In another terminal, forward webhooks:

```powershell
stripe listen --forward-to http://localhost:5000/api/v1/payments/webhook
```

Use the webhook signing secret printed by Stripe CLI as
`STRIPE_WEBHOOK_SECRET`. To create local demo accounts, configure
`DEMO_SEED_ENABLED`, `DEMO_SEED_PASSWORD`, and the three demo email variables in
the backend environment, then run `pnpm seed:demo` from `backend`.

## Environment variables

Values belong in private environment files; the lists below name variables
only, not their secret values.

### Frontend

- `NEXT_PUBLIC_BASE_URL` — backend API root, such as
  `http://localhost:5000/api/v1`.
- `JWT_ACCESS_SECRET` — server-only value matching the backend JWT access
  secret; do not expose it with a `NEXT_PUBLIC_` prefix.

### Backend

Required by the backend environment loader:

- Server/database: `PORT`, `NODE_ENV`, `DB_URL`, `FRONTEND_URL`.
- Auth/session: `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES`,
  `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES`, `BCRYPT_SALT_ROUND`,
  `EXPRESS_SESSION_SECRET`.
- Google OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_CALLBACK_URL`.
- Cloudinary: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET`.
- Email: `RESEND_API_KEY`, `SMTP_FROM`, `SMTP_HOST`, `SMTP_PORT`,
  `SMTP_USERNAME`, `SMTP_PASSWORD`.

Required to use Stripe billing/webhooks: `STRIPE_SECRET_KEY` and
`STRIPE_WEBHOOK_SECRET`. Optional demo-seed settings:
`DEMO_SEED_ENABLED`, `DEMO_SEED_PASSWORD`, `DEMO_PLATFORM_ADMIN_EMAIL`,
`DEMO_ORG_ADMIN_EMAIL`, `DEMO_ORG_MEMBER_EMAIL`, and
`DEMO_SEED_STRIPE_PRICE_ID`.

See [`../backend/.env.example`](../backend/.env.example) for placeholder
configuration. Do not copy real secrets into this README.

## AI-assisted development

AI tools were used to inspect the existing application structure, assist with
UI/API integration, debug type and runtime errors, and draft documentation.
Generated changes were reviewed against the repository and validated with the
frontend lint, TypeScript, and production-build commands. No private
credentials should be supplied to AI tools or included in generated source.

## Known limitations

- The frontend has no dedicated automated test script. Run lint, TypeScript,
  and production build checks, then test checkout and webhook delivery in
  Stripe test mode.
- Abandoned onboarding records remain `PENDING`; there is no frontend cleanup
  flow for them.
- Payment confirmation depends on a reachable backend webhook and configured
  Stripe test/live environment. A redirect from Stripe is not final
  confirmation.
- The same-origin Next.js route must be used for authenticated browser API
  requests; direct browser calls to a separate API domain cannot use the
  frontend-origin HttpOnly cookie.
- The invitation API does not expose a pending-invitation listing endpoint, so
  the dashboard cannot reconstruct invitations that were created before the
  current page session.

Run the frontend checks from `frontend`:

```powershell
pnpm exec tsc --noEmit
pnpm lint
pnpm build
```
