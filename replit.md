# JamJar Pro - Musician Management Platform

JamJar Pro is a comprehensive gig and financial management platform for freelance musicians, serving as a "digital back office" for managing gigs, finances, and band logistics.

## Run & Operate

*   **Install dependencies:** `npm install`
*   **Run dev server:** `npm run dev`
*   **Build for production:** `npm run build`
*   **Typecheck:** `npm run typecheck`
*   **Generate Drizzle migrations:** `drizzle-kit generate:pg`
*   **Push Drizzle schema to DB:** `drizzle-kit push:pg`
*   **Required Environment Variables:** `DATABASE_URL`, `SUPABASE_KEY`, `SUPABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `ADMIN_EMAIL`, `GITHUB_PAT`
*   **Push to GitHub:** `git -c credential.helper='store --file /tmp/.git-creds' push origin replit-agent:main` (agent handles this on request)

## Stack

*   **Frontend:** React with TypeScript, Vite, Wouter, TanStack Query v5, shadcn/ui, Tailwind CSS, React Hook Form, Zod
*   **Backend:** Express.js with TypeScript
*   **ORM:** Drizzle ORM (PostgreSQL)
*   **Auth:** Passport.js (Local, Google OAuth), Supabase token verification
*   **Build Tool:** Vite

## Where things live

*   `client/`: Frontend application
*   `server/`: Backend API
*   `db/`: Drizzle ORM schema, migrations
*   `types/`: Shared TypeScript types
*   `client/src/index.css`: Tailwind CSS and custom CSS variables (source of truth for theming)
*   `db/schema.ts`: Database schema definition (source of truth for DB structure)
*   `server/routes/`: API endpoint definitions
*   `BRAND.md`: Full brand guidelines

## Architecture decisions

*   **Shadcn/ui for UI consistency:** Provides accessible, customizable components built on Radix UI.
*   **TanStack Query for server state:** Efficient data fetching, caching, and mutation management.
*   **Drizzle ORM with Neon:** Type-safe database interactions with a serverless PostgreSQL solution.
*   **Session-based authentication:** Passport.js with a PostgreSQL session store for robust user sessions.
*   **Supabase for file storage:** Handles all user-uploaded content (receipts, invoices, submissions) with signed URLs for security and IDOR protection.
*   **Admin guard pattern:** `ADMIN_EMAIL` secret checked server-side via `isAdminUser(req)` in `server/routes.ts`; mirrored client-side via `AdminRoute` component (`client/src/lib/admin-route.tsx`) calling `GET /api/admin/check`.
*   **GitHub repo:** `https://github.com/healisg/JamJarPro` — push via agent on request using `GITHUB_PAT` secret.

## Product

*   **Gig Management:** Full lifecycle management (Enquiry to Completed), booking conflict detection, calendar export.
*   **Financial Management:** Invoicing, quoting, expense tracking, mileage tracking, UK tax tools.
*   **Band Management:** Global band roster, per-gig pay splitting, manager dashboard for artist management.
*   **Client Management:** CRM, public booking pages.
*   **Authentication & Authorization:** Session-based, Google OAuth, role-based access, subscription tiers.
*   **Content Hub:** For managers to receive and distribute creative submissions to artists.
*   **Admin Waitlist Dashboard:** Analytics dashboard at `/admin/waitlist` (admin-only) — KPI cards, signups chart, role/source breakdowns, referral leaderboard, searchable entries table, CSV export.

## User preferences

Preferred communication style: Simple, everyday language.

**Social media designs:** Every exported social media asset (TikTok, Instagram, Facebook, X/Twitter) must be placed on the Canvas as the default — this is where sense-checking happens. Always add assets to the canvas immediately after export, organised in clearly labelled platform/week groups. Also present the final exported file directly in chat using `present_asset` so it can be downloaded immediately.

**For any ad/social creative work (X, TikTok, Instagram, LinkedIn, OG cards, paid display): read `BRAND.md` §12 "Ad & Social Creative Standard" first. It is the single source of truth — colour, fonts, layout grammar, depth recipe, format dimensions, drift errors, and reference files.**

Brand colours are non-negotiable — these are the canonical values used by the OG cards (`client/public/og-card-*.html`) and the home page hero. Never deviate. Never invent variants.
- Background ink: `#0a0a0f` (deep midnight — no gradients, no lightened variants)
- Cream (headlines / body): `#f5efe2`
- Amber accent: `#f59e0b` (Tailwind amber-500) — the ONE key payoff word per headline gets full amber italic treatment (e.g. "*inbox.*", "*sings.*", "*actually needs.*"). CTA buttons, wordmark "Pro.", eyebrow rules also use `#f59e0b`. Never amber on full headline lines, never amber on supporting/upright words. Do NOT use the muted brown-amber `#C8853A` — that is wrong and was a drift error.
- Amber soft (subtle accents): `#b8770a`
- Sub / muted text (taglines, meta): `#cdc3b0`
- Amber at reduced opacity (domain label, hairlines): `rgba(245,158,11,0.65)` and `rgba(245,158,11,0.28)` only

After completing any medium-to-large feature build, always follow up with a short "How to test this" section covering: where to find the new feature, the key steps to trigger and verify it works, and what a successful result looks like.

## Gotchas

*   **TanStack Query `queryFn`:** Every `useQuery` call *must* have an explicit `queryFn` to avoid silent hangs.
*   **Cache Invalidation:** Always use `invalidateQueries` after mutations, and `refetch()` for immediate UI updates.
*   **`apiRequest` signature:** Use `apiRequest(method, url, data?)` not `apiRequest(url, { method, body })`.
*   **IDOR Protection:** Critical for all routes handling user-specific data and Supabase file access.

## Pointers

*   **TanStack Query Documentation:** [https://tanstack.com/query/latest/docs/react/overview](https://tanstack.com/query/latest/docs/react/overview)
*   **Drizzle ORM Documentation:** [https://orm.drizzle.team/docs/overview](https://orm.drizzle.team/docs/overview)
*   **shadcn/ui Documentation:** [https://ui.shadcn.com/docs](https://ui.shadcn.com/docs)
*   **Tailwind CSS Documentation:** [https://tailwindcss.com/docs](https://tailwindcss.com/docs)
*   **React Hook Form Documentation:** [https://react-hook-form.com/get-started](https://react-hook-form.com/get-started)
*   **Zod Documentation:** [https://zod.dev/](https://zod.dev/)
*   **Supabase Storage Documentation:** [https://supabase.com/docs/guides/storage](https://supabase.com/docs/guides/storage)
*   **Stripe Documentation:** [https://stripe.com/docs](https://stripe.com/docs)