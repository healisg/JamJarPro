# JamJar Pro - Musician Management Platform

## Overview

JamJar Pro is a comprehensive gig and financial management platform for freelance musicians. It addresses challenges like irregular income tracking, expense management, booking conflicts, and professional invoicing. The platform aims to serve as an end-to-end "digital back office" for over 1 million potential gigging musicians in English-speaking markets, integrating gig management, financial tracking, calendar integration, and premium subscription features. The project is currently at an Alpha/MVP stage, ready for customer waitlist and testing, with ambitions to capture a significant market share by providing an all-in-one solution.

## User Preferences

Preferred communication style: Simple, everyday language.

After completing any medium-to-large feature build, always follow up with a short "How to test this" section covering: where to find the new feature, the key steps to trigger and verify it works, and what a successful result looks like.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite.
**Routing**: Wouter.
**State Management**: TanStack Query for server state.
**UI Framework**: shadcn/ui components built on Radix UI primitives.
**Styling**: Tailwind CSS with CSS variables.
**Form Handling**: React Hook Form with Zod validation.

**Key Design Decisions**:
- Use of Shadcn/ui for consistent, accessible, and customizable components.
- TanStack Query for efficient server data caching.
- Lightweight Wouter for simple routing and small bundle size.
- Zod for runtime type safety and form validation.

### Backend Architecture

**Framework**: Express.js with TypeScript.
**Database ORM**: Drizzle ORM with PostgreSQL (Neon serverless).
**Authentication**: Passport.js with Local Strategy, session-based authentication, and PostgreSQL session store. Supabase token verification is also supported.
**File Storage**: Supabase for receipt/document uploads.
**API Design**: RESTful endpoints with type-safe handling.

**Key Design Decisions**:
- Express for its maturity and middleware ecosystem.
- Drizzle ORM for type-safe database queries.
- Session-based authentication for security.
- Neon PostgreSQL for a serverless, scalable database.
- Separate development and production databases.

### Database Schema

**Core Tables**: `users`, `gigs`, `expenses`, `invoices`, `services`, `gig_services`, `activities`, `waitlist`, `payment_methods`, `clients`, `quotes`.
**Extended Gig Features**: `gig_members`, `gig_gear`, `gig_playlist`, `gig_messages`.
**Design Patterns**: Enum types for status fields, foreign keys for referential integrity, and timestamps.

### Feature Specifications

- **Quotes & Proposals**: Musicians can create, send, and manage price quotes with line items, public shareable pages, client acceptance/decline, and conversion to invoices.
- **Client CRM**: Comprehensive client management (`clients` table) with linked gigs and invoices, and UI for list and detail views.
- **Payment Methods**: Users can store multiple payment methods (UK Bank Transfer, IBAN, PayPal) for invoicing, with default selection and masked display.
- **Payment-Enabled Invoicing**: Clients can pay invoices directly online via Stripe Checkout, with secure public payment pages and automatic invoice status updates via webhooks and client-side verification.
- **Authentication & Authorization**: Session-based authentication using Passport.js with scrypt hashing. Supports user roles (`individual`, `band`, `manager`) and subscription tiers (`free`, `pro`, `manager`). Google OAuth login is integrated.
- **Public Booking Page**: Allows musicians to have a public booking page (`/book/:username-slug`) where clients can submit booking enquiries.
- **Booking Conflict Detection**: Server-side validation for hard conflicts (same time) and soft conflicts (within 2 hours) for bookings.
- **Calendar Integration**: Two-way synchronization with Google Calendar via OAuth2 (read/write access) and iCal support for import/export.
- **UK Tax Calculations**: Comprehensive UK self-employment tax calculations based on HMRC guidelines, including income tax bands, National Insurance, tax year support (April 6 - April 5), and a tax dashboard with quarterly estimates.
- **Mapping & Geolocation**: Uses OpenStreetMap/Leaflet for map display and Nominatim for geocoding, with coordinate caching to minimize API costs.

## External Dependencies

### Payment Processing
- **Stripe**: For subscription billing, payment collection (invoices), webhook handling, and customer portal. Supports multiple pricing tiers (Free, JamJar Pro, Manager).

### Email Services
- **Resend**: For transactional emails (e.g., waitlist signups, booking confirmations).

### File Storage
- **Supabase**: For storing user-uploaded documents and receipts.

### Database
- **Neon PostgreSQL**: Serverless PostgreSQL database solution.

### Analytics
- **Google Analytics 4**: For tracking user behavior and conversion events.

### Third-Party APIs
- **Google Calendar API**: For OAuth2 integration and calendar synchronization.
- **Google People API**: For retrieving user profile information during OAuth.

### UI Component Libraries
- **Radix UI**: Accessible component primitives.
- **shadcn/ui**: Pre-built component patterns.
- **Lucide React**: Icon library.
- **Chart.js**: For data visualization in dashboards.
- **Number Flow**: For animated number transitions.
- **date-fns**: For date formatting and manipulation.

### Form & Validation
- **React Hook Form**: For form state management.
- **Zod**: For schema validation.
- **@hookform/resolvers**: Integration between React Hook Form and Zod.