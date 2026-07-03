# Threat Model

## Project Overview

JamJar Pro is a publicly deployed musician management platform with a React/Vite frontend and an Express/TypeScript backend backed by PostgreSQL via Drizzle. It handles user accounts, sessions, invoices, expenses, documents, booking enquiries, manager-submitted content, waitlist data, Google OAuth/Calendar integration, Stripe billing, and Supabase-backed file storage.

Production assumptions for this repo:
- The deployed app is public on the internet.
- `NODE_ENV` is `production` in production.
- Replit terminates TLS for deployed traffic.
- The mockup sandbox (`/__mockup`) and dev email preview routes are dev-only unless production reachability is separately demonstrated.

## Assets

- **User accounts and sessions** — usernames, emails, password hashes, session cookies, Google-linked identities, and Supabase bearer-token-backed sessions. Compromise allows full account takeover.
- **Financial and business records** — gigs, invoices, quotes, expenses, mileage logs, payment methods, tax calculations, and client CRM records. These contain sensitive business data and sometimes bank/payment details.
- **Uploaded private files** — receipts, invoices, setlists, documents, and creative submissions stored in Supabase buckets. Unauthorized access would expose private financial or creative material.
- **Public access tokens** — invoice payment tokens, quote tokens, submission tokens, password reset tokens, and invitation/referral codes. These tokens are trust-bearing secrets and must resist guessing, replay abuse, and cross-user mixups.
- **Third-party credentials and linked accounts** — Stripe customer/subscription identifiers, Google Calendar OAuth tokens, Supabase service-role access, email service credentials. Misbinding or leakage can expose external accounts and downstream data.
- **Admin-only analytics** — waitlist analytics/export data behind the admin boundary. Exposure would leak prospect/contact information at scale.

## Trust Boundaries

- **Browser to API** — all client input is untrusted, including authenticated user input and public form submissions.
- **Session/Bearer auth to protected routes** — the app supports both Passport session auth and Supabase bearer-token-backed auth. Protected routes must apply equivalent server-side authorization regardless of auth mechanism.
- **Public token holders to private records** — invoice, quote, and submission token routes intentionally cross the normal auth boundary and therefore must strictly limit what each token can reveal or mutate.
- **API to PostgreSQL** — the Express server has broad database access; injection or broken authorization at the route layer can become full tenant-data exposure.
- **API to Supabase Storage** — the server issues signed URLs and performs privileged uploads/deletes using service-role access, so key validation and ownership checks are critical.
- **API to third parties** — Stripe webhooks and Google OAuth/Calendar flows cross external trust boundaries and must validate origin, callback integrity, and account binding.
- **User to admin boundary** — admin access is determined server-side from `ADMIN_EMAIL`; admin-only waitlist analytics/export routes must never be reachable by regular users.

## Scan Anchors

- **Production entry points:** `server/index.ts`, `server/routes.ts`, `server/auth.ts`, `server/transactionRoutes.ts`, `server/stripe.ts`, `server/google-calendar.ts`, `server/supabase-auth.ts`, `server/supabase-storage.ts`.
- **Highest-risk code areas:** auth/session flows, public token routes (`/api/public/*`, `/api/book/*`, `/api/waitlist/*`), signed URL issuance, manager/shared-hub file access, Stripe webhook/payment flows, Google OAuth/Calendar account linking.
- **Surface split:** public routes include waitlist, booking, public invoice/quote/payment pages, and public submission links; authenticated routes include most `/api/*`; admin-only routes are `/api/admin/*`.
- **Usually dev-only:** `__mockup` proxy and `/dev/email-preview*` routes should be ignored unless production exposure is shown.

## Threat Categories

### Spoofing

The application relies on session cookies, Google OAuth, Supabase bearer tokens, and public bearer-style tokens embedded in URLs. The system must bind every authentication or callback flow to the correct user and MUST reject forged or replayed external OAuth/webhook interactions. Session identifiers and public tokens MUST be unpredictable, and login/account-linking flows MUST include anti-CSRF state where applicable.

### Tampering

Users can create and modify gigs, invoices, expenses, quotes, submissions, documents, and client records. The server MUST treat all client input as untrusted, enforce server-side ownership checks on every object mutation, and validate file keys before issuing signed URLs or deletes. Public quote/invoice/submission token flows MUST only permit the exact state transitions intended for that token.

### Information Disclosure

This app stores PII, financial records, private uploaded files, and external account tokens. API responses, logs, and public token endpoints MUST not expose secrets, passwords, raw OAuth tokens, or unrelated tenant data. Signed URL routes MUST only issue access for files that belong to the requesting principal or authorized token holder.

### Denial of Service

Several unauthenticated endpoints accept form submissions, uploads, or token lookups, and authenticated routes can trigger expensive third-party operations. Public auth, booking, waitlist, and token endpoints MUST have abuse-resistant behavior so attackers cannot brute-force credentials/tokens or generate unbounded email, upload, or payment traffic.

### Elevation of Privilege

Because the backend is multi-tenant and includes admin-only and manager-only capabilities, broken object-level authorization would directly expose other users’ records or files. Every route that accepts IDs, storage keys, public tokens, or manager/artist relationships MUST enforce server-side ownership/relationship checks before reading, mutating, exporting, or distributing data. External account linking flows MUST not let one user bind another user’s Google/Stripe-related state.