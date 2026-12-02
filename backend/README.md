# Multi-Tenant SaaS Subscription Platform

Assessment project for an organization-based SaaS subscription platform.

- **Live application:** [https://multi-tenant-saa-s-subscription-pla-peach.vercel.app](https://multi-tenant-saa-s-subscription-pla-peach.vercel.app)
- **Frontend:** Next.js, React, TypeScript, TanStack Query
- **Backend:** Node.js, Express 5, TypeScript
- **Database:** MongoDB with Mongoose
- **Authentication:** Passport Local, bcryptjs, JWT
- **Billing:** Stripe Checkout and signed webhooks
- **Email:** Resend/email utilities configured through environment variables

The repository is organized into `frontend/` and `backend/`. The frontend is
deployed to Vercel at the live link above. The API must also be running and the
frontend's `NEXT_PUBLIC_BASE_URL` must point to it for authenticated and
data-backed features to work.

## Architecture

The backend is a modular monolith. API modules are mounted beneath `/api/v1`
from `src/app/routes/index.ts`. Each feature generally separates:

- **Routes:** HTTP methods, paths, role guards, and validation middleware.
- **Controllers:** Express request/response handling.
- **Services:** business rules, authorization checks, Stripe calls, and database
  operations.
- **Models/interfaces:** Mongoose schemas, indexes, and TypeScript contracts.
- **Validation:** Zod request schemas.

Shared authentication, error handling, configuration, and utilities live under
`src/app/middleware`, `src/app/config`, and `src/app/utils`. The intended request
flow is `route -> middleware -> controller -> service -> model/database`.

The frontend is a Next.js application. TanStack Query is used for server-state
fetching/caching, with shared API configuration in
`frontend/src/config/env.ts`.

## Database design

| Model | Purpose |
| --- | --- |
| `Organization` | Tenant profile and lifecycle status |
| `User` | Platform admin, organization admin, or organization member |
| `Plan` | Price, currency, recurring interval, features, limits, and optional Stripe Price ID |
| `Subscription` | Organization's current/historical plan and Stripe subscription state |
| `Payment` | Payment amount/status and Stripe Checkout, PaymentIntent, and invoice references |
| `Transaction` | Billing transaction history for platform and tenant views |
| `Invitation` | Hashed invitation token, target organization, role, and expiry |
| `WebhookEvent` | Stripe event ID, processing status, and failure information |

Tenant-owned records reference an organization ID. Indexes support organization
history queries and uniqueness/idempotency for user email, provider transaction,
Stripe payment/invoice, and webhook event identifiers.

## Multi-tenant isolation and access control

The server authenticates users using signed JWTs and checks roles on protected
routes. Platform-admin routes are separate from tenant routes. Tenant services
derive the organization ID from the authenticated user rather than trusting an
organization ID supplied by the caller. Organization member, subscription,
payment history, invoice, member-management, and transaction operations are
scoped to that organization.

User profile updates are scoped to the current user's own ID and organization;
tenant users cannot change their role or organization through that update
endpoint. Organization members receive a limited organization projection
(organization name and plan name) and do not have access to organization-admin
billing or member-management routes. Platform admins can access cross-tenant
data by design.

Any new tenant-owned query or mutation must include the authenticated
`organizationId` in its database filter. Tests should include cross-tenant
read/update attempts, not just role checks.

## Authentication

- Passport Local checks email/password credentials.
- Passwords are hashed with `bcryptjs`; the User schema excludes passwords from
  normal queries and login explicitly selects the hash for comparison.
- Login returns an access token and sets the auth cookie. Protected API calls
  can use `Authorization: Bearer <access-token>`.
- JWT expiration is configured with `JWT_ACCESS_EXPIRES`; expired/invalid
  tokens are rejected by authentication middleware.
- Forgot-password sends a time-limited reset link; reset-password requires the
  corresponding authenticated token.
- Role checks are enforced by backend middleware, independently of frontend
  navigation or button visibility.

## Registration and payment flow

1. The client lists available plans using `GET /api/v1/plans`.
2. `POST /api/v1/organizations/onboarding` transactionally creates the
   organization, its admin user, and a **PENDING** subscription. The organization
   is created pending before payment; it is not activated from a frontend
   redirect.
3. The new admin logs in and calls `POST /api/v1/subscriptions/checkout` with the
   selected plan ID.
4. The backend checks that the plan is active and that its Stripe recurring
   Price ID matches the local plan's amount, currency, and billing interval. It
   creates a Stripe Checkout Session and returns its URL.
5. The client redirects the user to Stripe Checkout. The platform does not store
   card numbers, CVV, or full payment credentials.
6. Stripe posts signed events to `POST /api/v1/payments/webhook`. The backend
   verifies the signature using the exact raw request body and updates payment,
   subscription, organization, transaction, and webhook-event state.
7. The client reads `GET /api/v1/subscriptions/current` to display the
   server-confirmed status. A success URL redirect alone is not proof of
   payment.

The webhook handles Checkout completion/failure/expiry, invoice paid/failed,
and subscription created/updated/deleted events. Organization admins can also
request a plan change or schedule cancellation at the end of the current
Stripe billing period.

## Transactions, rollback, and webhook idempotency

Mongoose `connection.transaction` is used for organization onboarding,
invitation acceptance, and Stripe webhook database changes. Webhook event
processing records the event ID and applies related database writes in the same
MongoDB transaction. If a database write fails, the transaction aborts so
related payment/subscription/organization/transaction changes are not partially
committed; the event is then marked failed outside the aborted transaction for
diagnosis and retry.

Processed Stripe event IDs are recognized as duplicates and are not applied
again. Unique indexes on event/provider identifiers provide an additional
database-level safeguard. Stripe API retrieval needed for event processing is
performed outside the MongoDB transaction; database mutations are transactional.

**MongoDB transactions require a replica set.** A standalone local MongoDB
instance will not support these flows. The test suite uses transactional
test doubles for rollback/idempotency cases; it does not replace integration
tests against a replica-set database.

## Security notes

- Keep `.env` files out of source control. Never commit or share JWT, Stripe,
  email-provider, OAuth, or database credentials.
- Use Stripe test-mode keys for development. Store Stripe Price IDs, not card
  details.
- Verify webhook signatures before processing events; do not trust browser
  redirects to activate a subscription.
- Use strong, unique passwords and a sufficiently long
  `DEMO_SEED_PASSWORD`; demo seeding is opt-in and refuses to run in production.
- Backend authorization and tenant scoping are required even when frontend
  routes are protected.
- **Rate limiting** for login, password-reset, and invitation endpoints is a
  known gap and should be added before production use.
- Configure CORS, cookies, HTTPS, and secrets for the actual deployment
  environment; do not assume local development settings are production-safe.

## Environment variables

Create `backend/.env` from `backend/.env.example`. Never commit the local file.

### Backend required variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Required by configuration; current `src/server.ts` listens on port `5000` directly |
| `NODE_ENV` | `development` or `production` |
| `DB_URL` | MongoDB connection string; use a replica-set URI for transactions |
| `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES` | Access-token signing and expiry |
| `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES` | Refresh-token configuration |
| `BCRYPT_SALT_ROUND` | bcrypt work factor |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Google OAuth configuration |
| `EXPRESS_SESSION_SECRET` | Express session signing secret |
| `FRONTEND_URL` | Frontend origin and billing/reset links |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image storage configuration |
| `RESEND_API_KEY`, `SMTP_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | Email provider/sender configuration |

### Optional integration and demo variables

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Stripe secret key; required for checkout and Stripe API calls |
| `STRIPE_WEBHOOK_SECRET` | Signing secret printed by the active Stripe CLI listener |
| `DEMO_SEED_ENABLED` | Set to `true` to seed demo records at server startup; defaults to disabled |
| `DEMO_SEED_PASSWORD` | Shared local demo-account password; minimum 12 characters |
| `DEMO_PLATFORM_ADMIN_EMAIL` | Seed platform admin email; defaults to `platform-admin@seed.local` |
| `DEMO_ORG_ADMIN_EMAIL` | Seed organization admin email; defaults to `org-admin@seed.local` |
| `DEMO_ORG_MEMBER_EMAIL` | Seed organization member email; defaults to `org-member@seed.local` |
| `DEMO_SEED_STRIPE_PRICE_ID` | Matching recurring test Price ID for the seeded plan |

### Frontend variable

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_BASE_URL` | Backend API base URL including `/api/v1`; defaults to `http://localhost:5000/api/v1` |

## Run locally

Requirements: Node.js compatible with the project dependencies, pnpm, and a
MongoDB replica set.

1. Configure `backend/.env` using the variables above.
2. Start the backend:

   ```sh
   cd backend
   pnpm install
   pnpm run dev
   ```

   The current server listens at `http://localhost:5000`.

3. Configure the frontend's `NEXT_PUBLIC_BASE_URL`, then start it in a second
   terminal:

   ```sh
   cd frontend
   pnpm install
   pnpm run dev
   ```

4. For local Stripe webhooks, keep the backend running and start Stripe CLI in a
   separate terminal. Authenticate with Stripe CLI first, then forward the
   supported events:

   ```sh
   stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,invoice.paid,invoice.payment_failed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted --forward-to localhost:5000/api/v1/payments/webhook
   ```

   Copy the `whsec_...` value printed by this listener into
   `STRIPE_WEBHOOK_SECRET`, then restart the backend. Complete a Checkout Session
   created by the application to test the full flow.

### Seed demo accounts

For local testing only, set `DEMO_SEED_ENABLED=true` and a strong
`DEMO_SEED_PASSWORD` (at least 12 characters). The seed creates or updates a
platform admin, organization admin, organization member, demo organization,
demo monthly plan, and a pending subscription. All three demo users share that
password. Optional demo emails and Stripe Price ID can be overridden with the
variables above.

The seed runs on every server start while `DEMO_SEED_ENABLED=true`; disable the
flag after the intended seed run if startup seeding is not wanted. To run it
explicitly:

```sh
cd backend
pnpm run seed:demo
```

Never enable demo seeding in production.

## Build and tests

Backend:

```sh
cd backend
pnpm run build
pnpm test
```

The current focused tests cover role authorization, user-update tenant scoping
and prevention of role escalation, member organization-data projection,
duplicate webhook processing, and rollback behavior using test doubles. They
are not full MongoDB/Stripe integration tests.

Frontend:

```sh
cd frontend
pnpm run build
```

## Known limitations and next steps

- MongoDB transaction tests should be supplemented with replica-set integration
  tests.
- Stripe Checkout and webhook behavior require configured test credentials and
  have not been verified against production credentials.
- Rate limiting for sensitive endpoints is not yet implemented.
- Payment-success/failure, subscription-change/cancellation, and
  expiring-subscription notification emails are incomplete.
- The frontend success/cancel UX and API connectivity depend on the deployment
  configuration; verify `NEXT_PUBLIC_BASE_URL` points to the deployed backend.
- `PORT` is validated as a required environment variable, but the current
  backend server startup uses a fixed port (`5000`); make this configurable
  before deploying to a host that assigns a dynamic port.
- Automated CI/CD and video walkthroughs are not included here.

## AI tool usage

AI tools assisted with code exploration, implementation, and documentation.
The project owner reviewed and validated the changes with the available build
and focused tests. The owner should be prepared to explain, verify, and modify
the authentication, tenant-isolation, transaction, and webhook flows during
review.
