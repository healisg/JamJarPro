# JamJar Pro - Musician Management Platform

## Overview

JamJar Pro is a comprehensive gig and financial management platform for freelance musicians. It addresses challenges like irregular income tracking, expense management, booking conflicts, and professional invoicing. The platform serves as an end-to-end "digital back office" for gigging musicians worldwide, integrating gig management, financial tracking, calendar integration, invoicing, quoting, band management, and tax tools. The project is currently at an Alpha/MVP stage with an active waitlist, ready for testing and early adopters. Note: the product has UK-specific tax features (HMRC tools) but the primary target audience is global — all freelance musicians regardless of country.

## Brand Direction — A: Midnight Stage (locked 2026-04-29)

Chosen after a 14-site competitor visual audit (Direct / Adjacent / Aspirational buckets).

**Core principles:**
- Deep midnight canvas (`230 22% 7%` dark bg) with warm amber signal colour (`35 72% 50%`)
- Type-led design: **Playfair Display** (editorial serif) for hero headlines and section titles; **Inter** for all body/UI text
- No purple anywhere — amber is the single brand accent
- Feeling-led hero (no product-screenshot-first); one-line hero copy target (≤6 words)
- Whitespace = authority; don't cram the fold

**Palette tokens (CSS variables in `client/src/index.css`):**
- `--primary` / `--accent`: `35 72% 46%` (light) / `35 72% 50%` (dark) — warm amber
- `--primary-foreground`: dark midnight on amber buttons (premium gold-on-black look)
- `--background` dark: `230 22% 7%` · `--card` dark: `228 20% 11%` · `--sidebar-background` dark: `230 24% 5%`
- Green (`142 …`) kept as semantic colour for income/success/confirmed states only

**Type utility:** `.font-display` class loads Playfair Display. Use on `<h1>`, `<h2>`, hero copy, and section titles.

**Inspirations confirmed:** Snarky Puppy (midnight + warm gold, type-led), Bandzoogle (editorial serif, dark canvas), Wave Apps (typographic confidence), Apple (whitespace authority, one-line copy).

See `BRAND.md` for the full guidelines.

---

## User Preferences

Preferred communication style: Simple, everyday language.

After completing any medium-to-large feature build, always follow up with a short "How to test this" section covering: where to find the new feature, the key steps to trigger and verify it works, and what a successful result looks like.

## Critical Development Patterns

### TanStack Query — Mandatory Explicit queryFn

**Every `useQuery` call MUST have an explicit `queryFn`.** The global default queryFn silently hangs and never resolves. No exceptions.

```typescript
const { data } = useQuery({
  queryKey: ['/api/some-endpoint', id],
  queryFn: async () => {
    const res = await fetch(`/api/some-endpoint/${id}`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Failed: ${res.status}`);
    return res.json();
  },
});
```

### Cache Invalidation After Mutations

Always use `invalidateQueries` for cache busting. When reliable immediate refresh is needed (e.g. lists that must show new items right after add), also call `refetch()` from the query hook directly:

```typescript
const { data, refetch } = useQuery({ ... });

const refreshData = () => {
  queryClient.invalidateQueries({ queryKey: ['/api/endpoint', id] });
  refetch(); // Guarantees immediate network request
};
```

### apiRequest Signature

`apiRequest(method, url, data?)` — NOT `apiRequest(url, { method, body })`.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite.
**Routing**: Wouter.
**State Management**: TanStack Query v5 for server state.
**UI Framework**: shadcn/ui components built on Radix UI primitives.
**Styling**: Tailwind CSS with CSS variables.
**Form Handling**: React Hook Form with Zod validation.

**Key Design Decisions**:
- shadcn/ui for consistent, accessible, and customizable components.
- TanStack Query for efficient server data caching and mutation handling.
- Lightweight Wouter for simple routing and small bundle size.
- Zod for runtime type safety and form validation.

### Backend Architecture

**Framework**: Express.js with TypeScript.
**Database ORM**: Drizzle ORM with PostgreSQL (Neon serverless).
**Authentication**: Passport.js with Local Strategy, session-based authentication, and PostgreSQL session store. Supabase token verification is also supported. Google OAuth login integrated.
**File Storage**: Supabase for receipt/document uploads.
**API Design**: RESTful endpoints with type-safe handling.
**Email**: Resend for transactional emails (waitlist, booking confirmations, payment reminders, quote delivery).

### Database Schema

**Core Tables**: `users`, `gigs`, `expenses`, `invoices`, `services`, `gig_services`, `activities`, `waitlist`, `payment_methods`, `clients`, `quotes`, `locations`, `tax_profiles`, `notifications`

**Band / Roster**: `band_members` (global roster per user), `gig_member_payments` (per-gig pay splits)

**Gig Extended Features**: `gig_members`, `gig_gear`, `gig_playlist`, `gig_messages`

**Financial / Tax**: `mileage_logs`, `tax_profiles`

**Business Management**: `manager_artists`, `tasks`, `messages`, `documents`

**Enum Types**: `gig_status`, `quote_status`, `expense_category`, `payment_status`, `subscription_status`, `subscription_tier`, `account_type`, `invoice_status`, `payment_method_type`, `mileage_purpose`, and others.

**Design Patterns**: Enum types for status fields, foreign keys for referential integrity, timestamps on all tables.

## Feature Specifications

### Gig Management
Full lifecycle management: Enquiry → Offer Made → Confirmed → Completed. Each gig has tabbed views for Overview, Members, Budget, Gear, Playlist, Client, Messages. Booking conflict detection (hard: same time, soft: within 2 hours). Calendar export per gig (.ics).

### Invoicing & Payments
Create, send, and manage invoices linked to gigs or standalone. PDF generation client-side (jsPDF). Stripe Checkout for online payment via public `/pay/:token` pages. Automatic invoice status updates via Stripe webhooks. Payment reminder emails via Resend. Invoices linked to a specific payment method for bank detail display.

### Quotes & Proposals
Musicians can create, send, and manage price quotes with line items. Public shareable quote pages (`/quote/:token`) for client review. Client can accept or decline with a response message. Accepted quotes can be converted to invoices. Full quote lifecycle with status tracking (draft → sent → accepted/declined/expired → converted).

### Band Member Pay Splits
Per-gig band member management. Add members from a global roster or ad-hoc. Set fees as fixed amounts or percentages of the gig fee. Track payment status (paid/unpaid) per member per gig. Summary view shows gig fee, total band payout, user's take-home, and outstanding amounts.

### Band Roster
Global roster of band members with default fee settings. Members can be quickly added to any gig from the roster. Stores name, role, default fee, fee type, email, phone, notes.

### Payment Methods
Users can store multiple payment methods (UK Bank Transfer, IBAN, PayPal). Default payment method auto-linked to new invoices. Payment details appear in invoice PDFs and online payment pages. Full CRUD with IDOR protection (users can only manage their own methods).

### Expense Tracking
Categorised expense logging with receipt uploads (Supabase storage). Filter by gig, category, date. UK business expense categories.

### Mileage Tracking
Log business journeys with purpose categorisation (gig travel, equipment collection, rehearsal, meeting, other). HMRC-compatible mileage rate calculation. Tax year filtering and summary view.

### UK Tax Tools
Comprehensive UK self-employment tax calculations based on HMRC guidelines. Income tax bands, National Insurance contributions, tax year support (April 6 – April 5). Tax dashboard with quarterly estimates and filing guidance.

### Client CRM
Full client management with contact details, linked gigs, and linked invoices. List view and detail views. Clients auto-created from booking enquiries.

### Calendar Integration
Two-way synchronisation with Google Calendar via OAuth2 (read/write). iCal import/export. Calendar view of all gigs. Export individual gigs to `.ics`.

### Public Booking Page
Every user gets a public booking page at `/book/:username`. Clients can submit booking enquiries which flow into the gig pipeline as Enquiry-status gigs.

### Authentication & Authorisation
Session-based authentication with Passport.js and scrypt password hashing. Google OAuth login. User roles: `individual`, `band`, `manager`. Subscription tiers: `free`, `pro`, `manager`. IDOR protection on all routes.

### Subscription & Billing
Stripe billing for Pro and Manager tiers. Customer portal for subscription management. Webhook handling for subscription lifecycle events.

### Dashboard
Financial overview with income/expense charts, recent gigs, upcoming bookings, tax summaries, and AI-powered insights personalised to the user's genre and location.

### Waitlist
Landing page with waitlist signup form. Emails sent via Resend on signup. Referral tracking.

### Manager Dashboard
Dedicated workspace for users with the `manager` account type and subscription tier. Managers can build and manage a roster of artists via two methods: (1) sending email invitations to existing platform users, or (2) adding artists manually (for artists not yet on the platform). Each roster entry stores a commission rate and permission level (`view`, `edit`, `admin`). The dashboard provides an overview of managed artists, pending invitations, aggregate gig counts, monthly revenue across all artists, and total commission earned. Managers can view upcoming gigs and pending invoices aggregated across their entire roster. Backed by the `manager_artists` schema table and `/api/manager/*` routes. Also supported by the `tasks` table for manager-artist task collaboration and the `messages` table for direct messaging.

### Creative Content Submissions Hub
Managers receive song / score / lyrics submissions through a personal public link (`/submit/:token`) — no account required. Each submission is captured in `content_submissions` with submitter name & email, type (song/score/lyrics), title, description, and either an uploaded file (audio / PDF / DOCX / TXT, up to 20 MB; stored in Supabase `submissions` bucket with signed URL delivery) or a content URL. Managers review and curate submissions at `/manager/submissions`, updating status (`pending` / `reviewed` / `approved`) and adding private notes. Distributing a submission marks it as shared and creates `notifications` rows for every active roster artist, who can then browse the work at `/shared-hub`. Roster artists see the Shared Hub link in the sidebar only when they have at least one accepted manager link. Backed by `/api/manager/submissions*`, `/api/shared-hub/*`, `/api/public/submit/:token`, and `/api/notifications` routes.

## External Dependencies

### Payment Processing
- **Stripe**: Subscription billing, invoice payment collection, webhook handling, customer portal.

### Email Services
- **Resend**: Transactional emails — waitlist confirmations, booking enquiry notifications, payment reminders, quote delivery.

### File Storage
- **Supabase Storage**: All user-uploaded files are stored in private Supabase Storage buckets:
  - `invoices` — gig invoice PDFs/DOCX (`gigs.invoice` column stores the Supabase object key)
  - `receipts` — expense receipt images/PDFs (`expenses.receipt` column stores the key)
  - `submissions` — content submission files (`content_submissions.file_url` column stores the key)
  - `setlists` — setlist file uploads (PDF, images, DOCX, TXT; max 10 MB)
  - `documents` — general user-uploaded documents (contracts, rider sheets, misc files); backed by the `documents` DB table with full CRUD via `/api/documents*` routes
  - `downloads` — **public** bucket for downloadable assets (e.g. musicians-tax-deduction-checklist.pdf)
  - Files are delivered via short-lived signed URLs (1 hour) for private buckets, or public Supabase URLs for the downloads bucket. No files are served directly from the Express server.
  - **IDOR protection on signed-URL routes**: `GET /api/gigs/:id/invoice/download` and `GET /api/expenses/:id/receipt/url` enforce bucket key-prefix ownership (`invoices/{userId}/` and `receipts/{userId}/`) before minting a signed URL, preventing cross-user access even if a column value is tampered.
  - Bucket initialisation and checklist PDF seeding happen at server startup via `initBuckets()` in `server/supabase-storage.ts`.
  - Migration script for legacy `/uploads/` paths: `scripts/migrate-files-to-supabase.ts`

### Database
- **Neon PostgreSQL**: Serverless PostgreSQL. Separate dev and production databases.

### Analytics & Observability
- **Google Analytics 4**: User behaviour tracking and conversion events. Custom `analytics` helper at `client/src/lib/analytics.ts` wraps GA4 event calls (hero CTA clicks, waitlist signups, etc.).
- **Microsoft Clarity**: Session recording and heatmaps. Snippet injected inline in `client/index.html` (tag ID `vk1z6ll3kb`); `<link rel="preconnect" href="https://www.clarity.ms">` added for performance. No environment variable — the tag ID is hardcoded in the HTML.

### SEO
- Meta foundation lives in `client/index.html`: `<title>`, `<meta name="description">`, Open Graph (`og:*`), Twitter Card tags, `robots` directive, `google-site-verification`, and `theme-color`.
- Canonical URL: `https://www.jamjarpro.com/`.
- OG image: `https://www.jamjarpro.com/og-image.jpg?v=7` (cache-busted with query param; physical file at `public/og-image.jpg` via `scripts/copy-og-image.js`).

### Third-Party APIs
- **Google Calendar API**: OAuth2 integration and two-way calendar sync.
- **Google People API**: User profile retrieval during OAuth.
- **OpenStreetMap / Nominatim**: Map display (Leaflet) and geocoding with coordinate caching.

### UI Component Libraries
- **Radix UI**: Accessible component primitives.
- **shadcn/ui**: Pre-built component patterns.
- **Lucide React**: Icon library.
- **Chart.js / Recharts**: Data visualisation in dashboards.
- **jsPDF**: Client-side PDF generation for invoices.
- **date-fns**: Date formatting and manipulation.
- **Framer Motion**: Animation and transitions.

### Form & Validation
- **React Hook Form**: Form state management.
- **Zod / drizzle-zod**: Schema validation and insert schema generation.
- **@hookform/resolvers**: React Hook Form ↔ Zod integration.

## Pages & Routes

### Public Routes
- `/` — Landing page
- `/landing` — Landing page (explicit alias)
- `/waitlist` — Landing page (waitlist entry point)
- `/waitlist/confirmed` — Post-signup waitlist confirmation page
- `/auth` — Combined login & registration page
- `/reset-password` — Password reset page
- `/book/:username` — Public musician booking page
- `/pay/:token` — Public invoice payment page (Stripe Checkout + bank transfer)
- `/quote/:token` — Public quote review page (accept/decline)
- `/privacy` — Privacy policy page
- `/terms` — Terms of service page
- `/contact` — Contact page
- `/help` — Help & support page

### App Routes (authenticated)
- `/app` — Authenticated home / app shell (HomePage)
- `/gigs` — Gig list; `/gigs/:id` — Gig detail (tabbed)
- `/expenses` — Expense tracker; `/expenses/:id` — Expense detail view
- `/income` — Income overview
- `/reports` — Financial reports & tax tools
- `/taxes` — UK tax tools (dedicated tax dashboard)
- `/budget` — Budget planning
- `/documents` — Invoices & quotes management
- `/contacts` — Client CRM
- `/calendar` — Calendar view
- `/band-roster` — Band member roster
- `/profile` — User profile (4 tabs: My Profile, Payment Details, Notifications, Booking Page)
- `/subscription` — Plan management
- `/pricing` — Pricing & plan comparison
- `/manager-dashboard` — Manager dashboard
- `/manager` — Alias for `/manager-dashboard`
