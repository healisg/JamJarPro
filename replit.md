# JamJar Pro - Musician Management Platform

JamJar Pro is a comprehensive gig and financial management platform for freelance musicians, serving as a "digital back office" for managing gigs, finances, and band logistics.

## Run & Operate

*   **Install dependencies:** `npm install`
*   **Run dev server:** `npm run dev`
*   **Build for production:** `npm run build`
*   **Typecheck:** `npm run typecheck`
*   **Generate Drizzle migrations:** `drizzle-kit generate:pg`
*   **Push Drizzle schema to DB:** `drizzle-kit push:pg`
*   **Required Environment Variables:** `DATABASE_URL`, `SUPABASE_KEY`, `SUPABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`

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

## Product

*   **Gig Management:** Full lifecycle management (Enquiry to Completed), booking conflict detection, calendar export.
*   **Financial Management:** Invoicing, quoting, expense tracking, mileage tracking, UK tax tools.
*   **Band Management:** Global band roster, per-gig pay splitting, manager dashboard for artist management.
*   **Client Management:** CRM, public booking pages.
*   **Authentication & Authorization:** Session-based, Google OAuth, role-based access, subscription tiers.
*   **Content Hub:** For managers to receive and distribute creative submissions to artists.

## User preferences

Preferred communication style: Simple, everyday language.

Brand colours are non-negotiable — never deviate from these exact values in any ad creative, card, or visual asset:
- Background: `#0d0f18` (pure Midnight — no gradients, no lightened variants)
- Headline / body text: `#f5f5dc` (Cream)
- Amber accent: `#C8853A` — the ONE key payoff word per headline gets full amber italic treatment (e.g. "*inbox.*", "*sings.*", "*actually needs.*"). CTA buttons, wordmark "Pro.", eyebrow rules also amber. Never amber on full headline lines, never amber on supporting/upright words.
- Muted cream (taglines/sublines): `rgba(245,245,220,0.55)` only
- Amber at reduced opacity (domain label): `rgba(200,133,58,0.6)` only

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