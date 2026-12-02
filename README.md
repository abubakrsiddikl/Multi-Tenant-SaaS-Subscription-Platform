# Multi-Tenant SaaS Subscription Platform

An organization-based SaaS platform with tenant-scoped dashboards, subscription
billing, and Stripe Checkout integration.

## Project at a glance

- **Frontend:** Next.js App Router, React, TypeScript, Tailwind CSS, and TanStack
  Query
- **Backend:** Node.js, Express 5, and TypeScript
- **Database:** MongoDB with Mongoose
- **Authentication:** Passport Local/Google, bcryptjs, JWT, and HttpOnly cookies
- **Billing:** Stripe Checkout and signed webhooks
- **Email and media:** Resend/SMTP utilities and Cloudinary

The repository contains two applications:

| Application | Directory | Local URL |
| --- | --- | --- |
| Frontend | [`frontend/`](frontend/) | http://localhost:3000 |
| Backend API | [`backend/`](backend/) | http://localhost:5000/api/v1 |

Deployment links listed in the existing application documentation:

- [Platform deployment](https://multi-tenant-saa-s-subscription-pla-peach.vercel.app)
- [Frontend demo](https://frontend-multi-tent-subscription.vercel.app)

The frontend requires a reachable backend for authenticated and data-backed
features. Set `NEXT_PUBLIC_BASE_URL` to the backend API URL for the environment.

## Architecture

The backend is a modular monolith. Feature modules are mounted beneath
`/api/v1`; the typical request flow is:

```text
route -> middleware -> controller -> service -> model/database
```

Routes define HTTP methods, role guards, and validation; controllers handle
HTTP requests and responses; services implement business rules, authorization,
Stripe operations, and database access. Shared middleware, configuration, and
utilities live under `backend/src/app/`.

The frontend uses Next.js App Router for public pages and authenticated
dashboards. TanStack Query manages API queries, mutations, loading/error states,
and cache invalidation. The browser sends credentialed requests directly to the
backend. Frontend route checks improve navigation but do not replace backend
authorization.

## Roles and tenant isolation

The platform supports `PLATFORM_ADMIN`, `ORG_ADMIN`, and `ORG_MEMBER` roles.
Organization users are associated with an `organizationId`. Protected backend
services derive the tenant from the authenticated user and scope tenant-owned
queries and mutations accordingly; a client-supplied organization ID is not an
authorization control.

Platform administrators can access platform-wide data. Organization
administrators manage their organization's billing and members, while members
have a more limited organization view. New tenant-owned operations must enforce
organization scoping on the server.

## Main data models

| Model | Purpose |
| --- | --- |
| `Organization` | Tenant profile, contact and billing details, lifecycle status |
| `User` | Platform or organization user, role, and organization reference |
| `Plan` | Price, currency, billing interval, features, limits, Stripe Price ID |
| `Subscription` | Organization plan and subscription lifecycle/billing periods |
| `Payment` | Payment status, amount, and Stripe Checkout/invoice references |
| `Transaction` | Billing transaction history |
| `Invitation` | Hashed invitation token, organization, role, and expiry |
| `WebhookEvent` | Stripe event ID, processing status, and failure details |

The models use MongoDB ObjectId references, timestamps, status enums, and
indexes for tenant lookups and external provider identifiers.

## Registration and billing flow

1. The client lists available plans from `GET /api/v1/plans`.
2. `POST /api/v1/organizations/onboarding` creates the organization, its admin,
   and a subscription in `PENDING` state.
3. The organization admin signs in and starts checkout through
   `POST /api/v1/subscriptions/checkout`.
4. The backend validates the selected plan and its Stripe recurring Price,
   creates a Checkout Session, and returns the Stripe URL.
5. The user completes checkout on Stripe. The platform does not store card
   numbers, CVV, or full payment credentials.
6. Stripe sends signed events to `POST /api/v1/payments/webhook`. The backend
   verifies the signature and updates payment, subscription, organization,
   transaction, and webhook-event records.
7. The frontend displays status returned by the API. A success redirect by
   itself does not confirm payment or activate an organization.

Webhook processing is idempotent by Stripe event ID, and related database
changes use MongoDB transactions. MongoDB transactions require a replica set;
Stripe API operations are external to those database transactions. Plan changes
and end-of-period cancellation are handled through the backend subscription
flow.

## Run locally

### Prerequisites

- Node.js 20.9 or later
- pnpm (the frontend declares pnpm 12.18.0)
- MongoDB configured as a replica set for transaction-backed flows
- Stripe test-mode credentials and Stripe CLI for local payment/webhook testing

### 1. Configure and start the backend

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` and set
the values required for your setup. In particular:

- Set `DB_URL` to your replica-set MongoDB URI, for example
  `mongodb://127.0.0.1:27017/howladar_prokasoni?replicaSet=rs0`.
- Set strong, private JWT and session secrets.
- Set `FRONTEND_URL` to `http://localhost:3000`.
- Configure Stripe, OAuth, email, and Cloudinary credentials if using those
  integrations.

Then run in a terminal:

```powershell
Set-Location backend
pnpm install
pnpm dev
```

The current backend startup listens on port `5000`; although `PORT` is present
in the environment configuration, the server currently uses a fixed port.

### 2. Configure and start the frontend

Create `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_BASE_URL=http://localhost:5000/api/v1
JWT_ACCESS_SECRET=<same-private-access-secret-as-backend>
```

`JWT_ACCESS_SECRET` is used server-side by the frontend route proxy. Do not
rename it with a `NEXT_PUBLIC_` prefix or expose its value to browser code.

Then run in a separate terminal:

```powershell
Set-Location frontend
pnpm install
pnpm dev
```

Open http://localhost:3000. The backend's `FRONTEND_URL`, CORS, and cookie
configuration must match the frontend origin.

### 3. Optional: Stripe webhooks

Set `STRIPE_SECRET_KEY`, configure a valid Stripe Price ID for the plan, and
start the Stripe CLI listener while the backend is running:

```powershell
stripe listen --forward-to http://localhost:5000/api/v1/payments/webhook
```

Set the `whsec_...` signing secret printed by Stripe CLI as
`STRIPE_WEBHOOK_SECRET` in `backend/.env`, then restart the backend. Use Stripe
test mode for local development.

### Optional: seed demo accounts

For local testing only, set `DEMO_SEED_ENABLED=true` and a strong
`DEMO_SEED_PASSWORD` of at least 12 characters in `backend/.env`. The three
demo accounts use that shared password; their email addresses can be configured
with the `DEMO_*_EMAIL` variables. Never enable demo seeding in production.

Run the seed command from the backend directory:

```powershell
Set-Location backend
pnpm seed:demo
```

The login demo buttons fill the configured public demo email addresses, but
demo passwords are not published in this README.

## Environment variables

Keep all environment files and secret values private. The complete placeholder
configuration is in [`backend/.env.example`](backend/.env.example).

### Frontend

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_BASE_URL` | Backend API base URL, including `/api/v1` |
| `JWT_ACCESS_SECRET` | Server-only secret matching the backend access-token secret |

### Backend

The backend environment configuration includes:

- **Server/database:** `PORT`, `NODE_ENV`, `DB_URL`, `FRONTEND_URL`
- **Authentication/session:** `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES`,
  `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES`, `BCRYPT_SALT_ROUND`,
  `EXPRESS_SESSION_SECRET`
- **Google OAuth:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_CALLBACK_URL`
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET`
- **Email:** `RESEND_API_KEY`, `SMTP_FROM`, `SMTP_HOST`, `SMTP_PORT`,
  `SMTP_USERNAME`, `SMTP_PASSWORD`
- **Stripe billing/webhooks:** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- **Optional demo seeding:** `DEMO_SEED_ENABLED`, `DEMO_SEED_PASSWORD`,
  `DEMO_PLATFORM_ADMIN_EMAIL`, `DEMO_ORG_ADMIN_EMAIL`,
  `DEMO_ORG_MEMBER_EMAIL`, `DEMO_SEED_STRIPE_PRICE_ID`

## Checks

Run commands from the relevant application directory.

Backend:

```powershell
Set-Location backend
pnpm build
pnpm test
pnpm lint
```

Frontend:

```powershell
Set-Location frontend
pnpm exec tsc --noEmit
pnpm lint
pnpm build
```

Backend tests use transactional test doubles for rollback and idempotency
scenarios; they are not a substitute for integration tests against a replica-set
MongoDB instance or live Stripe test credentials.

## Security and known limitations

- Never commit `.env` files, JWT/session secrets, Stripe keys, OAuth credentials,
  SMTP credentials, or demo passwords.
- Webhook signatures and backend authorization are security boundaries.
  Browser redirects, hidden buttons, and frontend route guards are not.
- Configure HTTPS, CORS, and cookies for the actual deployment domains.
  Separate-site frontend/API deployments may require a compatible shared-domain
  cookie or same-origin proxy strategy.
- Login, password-reset, and invitation endpoints need rate limiting before
  production use.
- Abandoned onboarding remains pending; notification and invitation-listing
  flows are incomplete.
- The backend currently listens on fixed port `5000` rather than using `PORT`.
- Validate deployment connectivity and Stripe webhook delivery in the target
  environment; local/test-mode success does not confirm production setup.