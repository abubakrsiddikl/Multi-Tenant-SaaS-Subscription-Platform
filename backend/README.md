# Multi-Tenant SaaS Subscription Platform — Backend

Express, TypeScript, MongoDB/Mongoose, JWT, and Stripe Checkout/webhooks for a
multi-tenant subscription platform. This repository currently contains the
backend only; there is no frontend application in this workspace.

## Architecture

The backend uses a small layered structure:

- `src/app/routes` mounts module routers under `/api/v1`.
- Each module separates Express routes, controllers, service logic, model/schema,
  interfaces, and request validation where applicable.
- Middleware handles authentication, validation, and centralized errors.
- Config and shared helpers live under `src/app/config` and `src/app/utils`.

Controllers translate HTTP requests and responses. Services own business rules
and database access. Mongoose models define persistence and indexes. This is a
modular monolith, not a collection of independently deployed services.

## Data model

- **Organization** owns organization admins and members.
- **User** has a role and, except for platform admins, an `organizationId`.
- **Plan** defines price, currency, recurring interval, features, limits, and
  optional Stripe Price ID.
- **Subscription** links one organization to a plan and tracks current status
  and Stripe subscription identifiers.
- **Payment** records each payment and optional Stripe invoice/session IDs.
- **Transaction** records billing events for history and reporting.
- **WebhookEvent** records Stripe event IDs and processing state for
  deduplication and failure diagnosis.

Indexes support tenant history lookups and unique provider/event identifiers.

## Tenant isolation and authorization

JWT authentication verifies the current user and enforces roles on protected
routes. Platform-admin routes are separate from organization-admin routes.
Tenant-facing services derive the organization ID from the authenticated user;
they do not accept a caller-selected organization ID for organization history,
subscription, invoice, or member operations. User self-updates are restricted
to the user's own record and scoped by their organization. Organization members
receive only an organization name and plan name from the organization overview
route; they cannot use billing/member-management routes.

Platform administrators can query across organizations by design. When adding a
tenant-owned endpoint, include `organizationId` in the database filter (including
updates/deletes) and test attempts to access a different tenant's record.

## Authentication

Credentials use Passport Local and `bcryptjs`; JWTs are returned at login and
also set in the auth cookie. Protected requests may use
`Authorization: Bearer <access-token>`. Forgot/reset password routes send a
reset email. The seed stores a bcrypt hash and login explicitly selects the
otherwise-hidden password field.

## Registration and Stripe flow

1. `GET /api/v1/plans` lists plans.
2. `POST /api/v1/organizations/onboarding` transactionally creates a pending
   organization, its admin, and a pending subscription.
3. The admin logs in and calls `POST /api/v1/subscriptions/checkout`.
4. The service validates that the configured Stripe recurring Price matches
   the local plan, creates a Checkout Session, and returns its URL.
5. Stripe sends a signed webhook to `POST /api/v1/payments/webhook`. The handler
   verifies the raw-body signature and applies related database changes in one
   MongoDB transaction. Re-delivery of a processed event is acknowledged as a
   duplicate without repeating its changes.
6. The client reads `GET /api/v1/subscriptions/current`; a browser redirect by
   itself is not treated as proof of payment.

The webhook handles checkout completion/failure/expiry, invoice paid/failed,
and subscription create/update/delete events. Invoice processing creates or
updates the corresponding payment and transaction record.

## Transactions and rollback

Organization onboarding, invitation acceptance, and Stripe webhook persistence
use Mongoose `connection.transaction`. In a webhook, the webhook event status
and payment/subscription/organization/transaction mutations are committed
together; an exception aborts those changes and the event is then marked failed
outside the aborted transaction for diagnosis/retry.

MongoDB transactions require a replica set (including for local testing); a
standalone MongoDB server is insufficient. Stripe API retrieval needed to
process a Checkout event occurs before opening the database transaction.

## Security notes

- Never store card numbers, CVV, or full payment credentials; Stripe Checkout
  handles payment details.
- Keep JWT, email-provider, and Stripe secrets in local environment variables;
  never commit `.env` or paste secret values into issues/logs.
- Webhook authenticity is checked against the exact raw request body.
- Demo seeding is disabled by default and explicitly refuses production.
- Rate limiting for login/password/email endpoints is not implemented yet.
- Configure real password-reset and invitation email delivery only for test
  inboxes while developing.

## Run locally

Requirements: Node.js, pnpm, and a MongoDB replica set. Install dependencies
from `backend/`:

```sh
pnpm install
pnpm run dev
```

Set the required variables from `.env.example` in an untracked `backend/.env`.
Required configuration currently includes `PORT`, `DB_URL`, `NODE_ENV`,
`JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES`, `JWT_REFRESH_SECRET`,
`JWT_REFRESH_EXPIRES`, `BCRYPT_SALT_ROUND`, Google OAuth values,
`EXPRESS_SESSION_SECRET`, `FRONTEND_URL`, Cloudinary values, `RESEND_API_KEY`,
and `SMTP_FROM`. Stripe values are optional for server startup, but required
for checkout and webhook processing:

- `STRIPE_SECRET_KEY` — Stripe test-mode secret key.
- `STRIPE_WEBHOOK_SECRET` — secret printed by Stripe CLI for the active listener.

For local Stripe testing, run the backend and Stripe CLI in separate terminals.
Forward the required event types to
`localhost:5000/api/v1/payments/webhook`, then set the CLI's `whsec_...` value
as `STRIPE_WEBHOOK_SECRET` and restart the backend. Complete a Checkout Session
created by this API to exercise the full flow.

### Demo accounts

The optional startup seed runs only when `DEMO_SEED_ENABLED=true`. Set
`DEMO_SEED_PASSWORD` to a local password of at least 12 characters. It creates
or updates:

- `DEMO_PLATFORM_ADMIN_EMAIL` (default `platform-admin@seed.local`)
- `DEMO_ORG_ADMIN_EMAIL` (default `org-admin@seed.local`)
- `DEMO_ORG_MEMBER_EMAIL` (default `org-member@seed.local`)

All three use the configured demo password. The seed creates a demo plan,
organization, and pending subscription. Set `DEMO_SEED_STRIPE_PRICE_ID` to a
real matching recurring test Price ID to enable checkout for that plan.
`DEMO_SEED_ENABLED` defaults to false. The seed preserves an existing
organization/subscription status and existing Stripe customer/subscription IDs
on subsequent server starts.

To run the seed script directly, temporarily set `DEMO_SEED_ENABLED=true` in
the environment and execute:

```sh
pnpm run seed:demo
```

When running only this command, the server does not start. If you leave the
flag enabled for `pnpm run dev` or `pnpm start`, the seed also runs at each
server startup. Set it back to false when startup seeding is not wanted. Do not
use demo credentials in production or commit real passwords.

## Build and tests

```sh
pnpm run build
pnpm test
```

The tests cover role authorization, user update scoping and role-escalation
prevention, member organization-data projection, signed webhook duplicate
handling, and webhook rollback behavior through a transactional test double.
They do not replace integration tests against a MongoDB replica set or live
Stripe test mode.

## Known limitations

- This repository has no frontend; the success/cancel UI routes must be provided
  by a client application.
- Payment/subscription email notifications and expiring-soon reminders are not
  implemented.
- Rate limiting and a full integration-test environment are still needed.
- MongoDB transaction behavior should additionally be verified against a
  replica-set test database before production use.
- Email delivery, Stripe Checkout, and webhook forwarding require valid local
  test configuration and are not exercised by the unit test suite.

## AI tool usage

AI assistance was used to inspect and modify parts of the codebase. The project
owner should review the changes, run the tests, and be able to explain and adapt
the authentication, tenant-scoping, transaction, and webhook behavior.