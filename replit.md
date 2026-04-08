# JamJar Pro - Musician Management Platform

## Overview

JamJar Pro is a comprehensive gig and financial management platform for freelance musicians. It helps with irregular income tracking, expense management, booking conflicts, and professional invoicing. The platform aims to be an end-to-end "digital back office" for over 1 million potential gigging musicians in English-speaking markets, combining gig management, financial tracking, calendar integration, and premium subscription features. The project is currently at an Alpha/MVP stage, ready for customer waitlist and testing.

## User Preferences

Preferred communication style: Simple, everyday language.

After completing any medium-to-large feature build, always follow up with a short "How to test this" section covering: where to find the new feature, the key steps to trigger and verify it works, and what a successful result looks like.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite for building.
**Routing**: Wouter (lightweight client-side router).
**State Management**: TanStack Query for server state.
**UI Framework**: shadcn/ui components built on Radix UI primitives.
**Styling**: Tailwind CSS with CSS variables for theming.
**Form Handling**: React Hook Form with Zod validation.

**Key Design Decisions**:
- Shadcn/ui for consistent, accessible, and customizable components.
- TanStack Query for efficient server data caching, reducing global state complexity.
- Wouter for a small bundle size and simple routing API.
- Zod for runtime type safety and form validation.

### Backend Architecture

**Framework**: Express.js with TypeScript.
**Database ORM**: Drizzle ORM with PostgreSQL (Neon serverless).
**Authentication**: Passport.js with Local Strategy and session-based authentication, backed by PostgreSQL session store.
**File Storage**: Supabase for receipt/document uploads.
**API Design**: RESTful endpoints with type-safe request/response handling.

**Key Design Decisions**:
- Express for its maturity and middleware ecosystem.
- Drizzle ORM for type-safe database queries.
- Session-based authentication for enhanced security on server-rendered pages.
- Neon PostgreSQL for a serverless database with connection pooling.
- Separate development and production databases for safe testing.

### Database Schema

**Core Tables**: `users`, `gigs`, `expenses`, `invoices`, `services`, `gig_services`, `activities`, `waitlist`, `payment_methods`, `clients`, `quotes`.
**Extended Gig Features**: `gig_members`, `gig_gear`, `gig_playlist`, `gig_messages`.
**Design Patterns**: Enum types for status fields, foreign keys for referential integrity, and timestamps for tracking. Hard deletes are used for simplicity.

### Quotes & Proposals

**Added: April 2026**

Musicians can create and send price quotes to clients before confirming a booking:
- **Quote lifecycle**: draft → sent → accepted/declined → (converted to invoice)
- **Line items**: Multiple line items with description, quantity, unit price, auto-calculated totals; VAT/tax field
- **Public view**: Shareable `/quote/:token` page where client can Accept or Decline without logging in
- **Email**: Sending a quote emails the client with line item breakdown and a link to the public page
- **Convert to Invoice**: Accepted quotes can be converted to a draft invoice in one click
- **Gig integration**: Sending a quote auto-updates the linked gig status to `quote_sent`
- **Database**: `quotes` table; `quote_status` enum; `quote_sent` added to `gig_status` enum
- **API Endpoints**: `GET/POST /api/quotes`, `PATCH/DELETE /api/quotes/:id`, `POST /api/quotes/:id/send`, `POST /api/quotes/:id/convert`, `GET /api/public/quote/:token`, `POST /api/public/quote/:token/respond`
- **UI Location**: Documents page → Quotes tab

### Client CRM (Contacts)

**Added: 2026**

Full client relationship management:
- `clients` table with userId FK; linked to gigs and invoices via `clientId`
- `/contacts` page with list + detail view; sidebar nav entry
- Invoice/gig forms with contact typeahead auto-filling all venue fields
- Client deletion safely nulls FK refs

### Payment Methods

**Added: November 27, 2025**

Users can store multiple payment methods (bank accounts) that appear on generated invoices:
- **Payment Types**: UK Bank Transfer (sort code + account number), IBAN (international), PayPal (email)
- **Features**: Multiple methods per user, default selection, masked display for security
- **Database**: `payment_methods` table with `paymentMethodId` foreign key in `invoices` table
- **UI Location**: Profile Settings > Payment Details tab
- **Invoice Integration**: Payment method selector in invoice forms, payment details displayed in preview and PDF

### Payment-Enabled Invoicing

**Added: November 27, 2025**

Clients can pay invoices directly online via Stripe Checkout:
- **Payment Flow**: Generate payment link → Client visits public payment page → Stripe Checkout → Auto-update invoice status
- **Database Fields**: `payment_token` (unique UUID for secure public access), `stripe_payment_intent_id`, `stripe_checkout_session_id`, `paid_via_stripe`
- **Public Page**: `/pay/:token` - Shows invoice details and "Pay Now" button (no authentication required)
- **API Endpoints**:
  - `POST /api/invoices/:id/generate-payment-link` - Generates unique payment link and copies to clipboard
  - `GET /api/public/invoice/:token` - Fetches invoice details for public payment page
  - `POST /api/public/invoice/:token/checkout` - Creates Stripe Checkout session for one-time payment
  - `POST /api/public/invoice/:token/verify` - Verifies payment status with Stripe and updates invoice (fallback for webhooks)
- **Webhook Handling**: `checkout.session.completed` event with `type: invoice_payment` metadata marks invoice as paid
- **Payment Verification**: On success page load, the frontend calls the verify endpoint to confirm payment with Stripe directly. This provides a reliable fallback when webhooks are not configured or fail to fire.
- **UI**: Credit card button in invoice list (Documents page) generates and copies payment link
- **Currency**: British Pounds (GBP)

**Stripe Webhook Setup** (for production):
1. Go to Stripe Dashboard → Developers → Webhooks
2. Add endpoint: `https://your-domain.com/api/stripe-webhook`
3. Select event: `checkout.session.completed`
4. Copy signing secret to `STRIPE_WEBHOOK_SECRET` environment variable

### Authentication & Authorization

**Strategy**: Session-based authentication using Passport.js with scrypt for password hashing. Sessions are stored in PostgreSQL. Dual authentication support includes traditional sessions and Supabase token verification. Protected routes are managed with middleware.

**User Roles**: `individual`, `band`, `manager` (via `account_type` enum).
**Subscription Tiers**: `free`, `pro`, `manager` (via `subscription_tier` enum).

### Google OAuth Login

**Updated: January 28, 2026**

Users can register and log in using their Google account via OAuth 2.0.

**Configuration**:
- The OAuth callback URL automatically uses `CUSTOM_DOMAIN` when set (prioritized over Replit domain)
- Callback URL format: `https://{CUSTOM_DOMAIN}/api/auth/google/callback`
- Current production callback: `https://www.jamjarpro.com/api/auth/google/callback`

**Google Cloud Console Setup**:
1. Go to Google Cloud Console → APIs & Services → Credentials
2. Select your OAuth 2.0 Client ID
3. Add the exact callback URL to "Authorized redirect URIs": `https://www.jamjarpro.com/api/auth/google/callback`
4. Save changes (may take a few minutes to propagate)

**Environment Variables Required**:
- `GOOGLE_CLIENT_ID` - OAuth client ID from Google Cloud Console
- `GOOGLE_CLIENT_SECRET` - OAuth client secret from Google Cloud Console
- `CUSTOM_DOMAIN` - Your custom domain (e.g., `www.jamjarpro.com`)

**Implementation**: `server/auth.ts` - Google Strategy with passport-google-oauth20

### Public Booking Page

**Route**: `/book/:username-slug` (public, no auth required)
**Slug Logic**: Username "Gordon Healis" → slug "gordon-healis". Server normalizes both the slug and stored usernames (strips non-alphanumeric chars, case-insensitive) for reliable matching.
**API**: `GET /api/book/:username` returns musician info; `POST /api/book/:username` submits a booking enquiry and sends confirmation emails via Resend.
**Name Validation**: Usernames allow spaces, uppercase, hyphens, underscores, and apostrophes. The booking slug is derived automatically.

### Booking Conflict Detection

**Rules**: Hard conflicts (same date and exact time) prevent booking. Soft conflicts (gigs within 2 hours) show a warning but allow booking. Server-side validation handles these checks.

### Calendar Integration

**Google Calendar OAuth2**: Provides full read/write access for two-way sync (export JamJar gigs to Google, import Google events). Encrypted token storage and automatic token refresh are implemented.
**iCal Support**: Generation of iCal (.ics) files from gigs and import of external iCal files.

## External Dependencies

### Payment Processing
- **Stripe**: For subscription billing and payment collection, including webhook handling and a customer portal.

**Implementation Details** (Added: November 18, 2025):
- **Checkout Flow**: Stripe Checkout (redirect-based) for subscription upgrades
- **Pricing Tiers**:
  - Free: £0/month - 5 gig limit, basic features
  - JamJar Pro: £9.99/month - Unlimited gigs, advanced features
  - Manager: £15.99/month - Multi-artist support (up to 10 artists)
- **Endpoints**:
  - `POST /api/stripe/create-checkout-session` - Creates Stripe checkout session
  - `POST /api/stripe/create-portal-session` - Opens Stripe customer portal for subscription management
  - `POST /api/stripe-webhook` - Handles subscription lifecycle webhooks
- **Webhook Events**: Handles subscription created, updated, deleted, invoice payment succeeded/failed
- **Feature Enforcement**: Gig creation limit enforced at API level based on subscription tier
- **Environment Variables Required**:
  - `STRIPE_SECRET_KEY` - Stripe secret API key
  - `VITE_STRIPE_PUBLIC_KEY` - Stripe publishable key (frontend)
  - `STRIPE_WEBHOOK_SECRET` - Webhook signing secret
  - `VITE_STRIPE_PRO_PRICE_ID` - Price ID for Pro tier monthly billing (create in Stripe Dashboard)
  - `VITE_STRIPE_PRO_PRICE_ID_ANNUAL` - Price ID for Pro tier annual billing (create in Stripe Dashboard)
  - `VITE_STRIPE_MANAGER_PRICE_ID` - Price ID for Manager tier monthly billing (create in Stripe Dashboard)
  - `VITE_STRIPE_MANAGER_PRICE_ID_ANNUAL` - Price ID for Manager tier annual billing (create in Stripe Dashboard)

### Email Services
- **Resend**: For transactional emails, including welcome emails for waitlist signups and support acknowledgments.

### File Storage
- **Supabase**: For storing receipts and documents.

### Database
- **Neon PostgreSQL**: Serverless PostgreSQL database.

### Analytics
- **Google Analytics 4**: For user behavior tracking and conversion events.

### Third-Party APIs
- **Google Calendar API**: For OAuth2 integration and calendar synchronization.
- **Google People API**: For retrieving user profile information.

### Maps & Geolocation

**Updated: January 8, 2026**

Maps now use free OpenStreetMap/Leaflet instead of Google Maps to reduce API costs:
- **Map Display**: Leaflet with OpenStreetMap tiles (completely free, no API limits)
- **Geocoding**: Nominatim (free OSM geocoder) for address-to-coordinates conversion
- **Coordinate Caching**: Coordinates stored in database (`latitude`/`longitude` fields on gigs and locations) to avoid repeated geocoding
- **Google Maps Link**: "Open in Maps" button on map views for navigation (uses free link, no API costs)
- **Cost Reduction**: Estimated 80-90% reduction in mapping costs vs Google Maps

**Components**:
- `client/src/components/ui/leaflet-map.tsx` - OpenStreetMap-based map component
- `client/src/components/ui/google-map.tsx` - Legacy Google Maps (kept for reference, not actively used)

### UI Component Libraries
- **Radix UI**: Accessible component primitives.
- **shadcn/ui**: Pre-built component patterns.
- **Lucide React**: Icon library.
- **Chart.js**: For data visualization.
- **Number Flow**: For animated number transitions.
- **date-fns**: For date formatting and manipulation.

### Form & Validation
- **React Hook Form**: For form state management.
- **Zod**: For schema validation.
- **@hookform/resolvers**: Integration with React Hook Form and Zod.

## UK Tax Calculations

**Added: November 27, 2025**

The platform includes comprehensive UK self-employment tax calculations following HMRC guidelines.

### Tax Year Format
- Uses UK tax year format: April 6 - April 5 (e.g., "2024-25" covers April 6, 2024 to April 5, 2025)
- Tax year selector allows viewing current and previous years
- Supports years from 2020-21 through 2024-25

### Income Tax Bands (2024-25)
- **Personal Allowance**: £12,570 (tax-free)
- **Basic Rate**: 20% on income £12,571 - £50,270
- **Higher Rate**: 40% on income £50,271 - £125,140
- **Additional Rate**: 45% on income over £125,140

### National Insurance Contributions
- **Class 2 NI**: £3.45/week (£179.40/year) if profits > £12,570
- **Class 4 NI**: 6% on profits £12,570 - £50,270
- **Class 4 NI (upper)**: 2% on profits above £50,270

### API Endpoints
- `GET /api/taxes/years` - Returns available tax years for selector
- `GET /api/taxes/summary?taxYear=2024-25` - Full tax breakdown for selected year
- `GET /api/taxes/quarterly-estimate?taxYear=2024-25` - Projected annual tax based on YTD data

### Tax Dashboard Features
- Income tax breakdown by band with amounts
- National Insurance contributions (Class 2 and 4)
- Effective tax rate calculation
- Take-home pay after all taxes
- Quarterly payment estimates
- Tax year progress indicator
- Expense deductions by category chart

### Implementation Files
- `server/utils/uk-tax.ts` - Tax calculation utility with all rates and logic
- `client/src/pages/taxes-page.tsx` - Tax dashboard UI
- `server/routes.ts` - Tax API endpoints