# JamJar Pro - Musician Management Platform

## Overview

JamJar Pro is a comprehensive gig and financial management platform designed specifically for freelance musicians. It addresses the unique challenges musicians face with irregular income tracking, expense management, booking conflicts, and professional invoicing.

The platform serves over 1 million potential gigging musicians in English-speaking markets, providing an end-to-end "digital back office" that combines gig management, financial tracking, calendar integration, and premium subscription features.

**Current Stage**: Alpha/MVP - Ready for customer waitlist and testing

## Recent Changes

### November 14, 2025
- **Fixed Blank Screen on Gig Detail Page**: Resolved issue where clicking a gig showed a blank white screen
  - Added missing `DashboardLayout` wrapper to `client/src/pages/gig-detail-new.tsx`
  - All render states (loading, error, success) now properly wrapped with dashboard layout
  - Error state (gig not found) displays user-friendly message with navigation instead of blank screen
  - Maintains consistent layout across all protected pages (header, sidebar, navigation)
  
- **Real Dashboard in Live Demo**: Replaced static mockup with actual JamJar Pro dashboard components
  - **DemoDataProvider** (`client/src/contexts/demo-data-context.tsx`): Synchronously intercepts `window.fetch` to mock API responses before components render
    - Intercepts /api/stats, /api/gigs, /api/expenses, /api/user endpoints
    - Returns realistic musician sample data: £2,450 income, 8 upcoming gigs, £380 expenses, 12 completed gigs
    - Includes 5 sample gigs (Jazz Night, Wedding, Corporate Event, Festival, Jazz Brunch)
    - Includes 9 sample expenses across all categories (travel, equipment, lodging, marketing, etc.)
    - Restores original fetch on component unmount
  - **DemoDashboard** (`client/src/components/demo-dashboard.tsx`): Wraps real production dashboard components
    - Uses actual QuickStats, FinancialOverview, UpcomingGigs, ExpenseCategoryChart components
    - Provides close button and "Join Waitlist" CTA within modal
    - All data populated via fetch interception - no mock HTML
  - **Landing Page Integration**: Modal now shows authentic product experience
    - Replaced 200+ lines of static HTML with single `<DemoDashboard />` component
    - Users see the ACTUAL JamJar Pro dashboard instead of simplified mockups
    - Charts render with real data visualization
    - Expense category pie charts display 6 tracked categories
    - Financial overview shows income/expense trends over time
  - **Technical Implementation**: Global fetch override with cleanup
    - Override happens synchronously during render (before children mount)
    - Prevents real API calls to protected endpoints
    - Global state management ensures single active override
    - Console-silent in production (debug logs removed)

### November 13, 2025
- **Live Demo Feature Enhancement (Plausible-Style)**: Upgraded dashboard preview to match Plausible's polished interaction style
  - Changed all "Try the full dashboard" labels to clean "Live demo" copy throughout the landing page
  - Added prominent "Live demo" link in hero section (below waitlist form) for better discoverability
  - Implemented smooth hover effects on all interactive demo elements:
    - Stat cards: Lift animation (-translate-y-1) with color-matched shadows
    - Gig cards: Lift + scaling dot indicators using group hover pattern
    - Expense cards: Lift + scaling icon backgrounds
    - Quick action buttons: Lift + colored border highlights
    - All transitions use duration-300ms with ease-out timing for professional feel
  - Comprehensive data-testid coverage for testing and analytics:
    - Entry points: hero-live-demo-link, preview-live-demo-button, card-live-demo-button
    - Stats: demo-stat-income, demo-stat-gigs, demo-stat-expenses, demo-stat-profit
    - Demo content: demo-gig-*, demo-expense-*, demo-action-*
    - CTAs: demo-join-waitlist-cta, demo-modal-join-waitlist-cta
  - Multiple entry points for Live Demo modal across landing page for better UX
  - End-to-end tested and verified with Playwright automation

### November 2, 2025
- **Social Media Sharing (Twitter Cards/Open Graph)**: Implemented rich preview cards for social sharing
  - Added Open Graph meta tags for Facebook, LinkedIn, and other platforms
  - Added Twitter Card meta tags for X/Twitter with large image format
  - Professional share image for social media posts (og-image.jpg)
  - Title: "JamJar Pro - Gig Management for Musicians"
  - Description highlights core features: gig tracking, expense management, invoicing
  - When shared on social platforms, displays branded card with image preview
  - **Important**: Run `node scripts/copy-og-image.js` before deploying to ensure image is in build output
  - Image locations: `client/public/og-image.jpg`, `server/public/og-image.jpg`, `dist/public/og-image.jpg`
  - **Twitter Card Fix**: Changed Twitter meta tags from `property` to `name` attribute (X/Twitter requirement)
  - Added cache-busting parameter `?v=1` to Twitter image URL to force X to refresh cached preview
  - Added required Content-Type meta tag (`<meta content="text/html; charset=UTF-8" name="Content-Type" />`) for Twitterbot parsing

### October 29, 2025
- **Email Service Migration**: Replaced SendGrid with Resend using Replit Connector
  - Better deliverability and simpler API
  - No URL tracking issues or SSL certificate warnings
  - Automatic API key management via Replit infrastructure
  - Domain verified: jamjarpro.com
  
- **Invoice Preview Feature**: Added HTML preview modal in /documents section
  - Users can preview invoices before downloading
  - Professional invoice template with all invoice details
  - Preview button (Eye icon) in both desktop table and mobile card views
  - Download PDF directly from preview modal
  - Full type safety with User and Invoice types

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack Query (React Query) for server state
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Form Handling**: React Hook Form with Zod validation

**Key Design Decisions**:
- Chosen shadcn/ui for consistent, accessible component library that can be customized
- TanStack Query eliminates need for complex global state management by caching server data
- Wouter selected over React Router for smaller bundle size and simpler API
- Zod provides runtime type safety and form validation in single schema definitions

### Backend Architecture

**Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL (Neon serverless)
- **Authentication**: Passport.js with Local Strategy and session-based auth
- **Session Store**: PostgreSQL-backed sessions (connect-pg-simple)
- **File Storage**: Supabase for receipt/document uploads
- **API Design**: RESTful endpoints with type-safe request/response handling

**Key Design Decisions**:
- Express chosen for its maturity and extensive middleware ecosystem
- Drizzle ORM provides type-safe database queries with minimal abstraction overhead
- Session-based auth (vs JWT) for better security on server-rendered pages
- Neon PostgreSQL for serverless database with connection pooling
- Separate development and production databases for safe testing

**Environment-Specific Configuration**:
- Development: Smaller connection pool (max 5), separate database
- Production: Larger pool (max 20), uses Neon's connection pooler for performance

### Database Schema

**Core Tables**:
- `users`: User accounts with profile data, subscription info, Google Calendar tokens
- `gigs`: Performance bookings with venue details, payment tracking, status management
- `expenses`: Expense records with categories, receipts, tax-deductible flags
- `invoices`: Professional invoices with PDF generation capability
- `services`: Reusable service templates for invoicing
- `gig_services`: Many-to-many relationship between gigs and services
- `activities`: User activity/changelog tracking
- `waitlist`: Pre-launch email collection with role segmentation

**Extended Gig Features**:
- `gig_members`: Team members associated with gigs
- `gig_gear`: Equipment/gear lists per gig
- `gig_playlist`: Song/set lists per gig
- `gig_messages`: Internal messaging system per gig

**Design Patterns**:
- Enum types for status fields (gig_status, payment_status, subscription_tier, etc.)
- Soft deletes not implemented - hard deletes used for simplicity
- Foreign keys enforce referential integrity
- Timestamps track creation/update times

### Authentication & Authorization

**Strategy**: Session-based authentication with Passport.js
- Password hashing using scrypt with random salts
- Session storage in PostgreSQL for persistence
- Dual auth support: Traditional sessions + Supabase token verification
- Protected routes with middleware checking authentication state

**User Roles** (via account_type enum):
- `individual`: Solo musicians
- `band`: Band accounts
- `manager`: Professional managers (Manager tier subscription)

**Subscription Tiers** (via subscription_tier enum):
- `free`: Basic features
- `pro`: Advanced analytics and unlimited gigs
- `manager`: Multi-artist management dashboard

### Booking Conflict Detection

**Conflict Rules**:
1. **Hard Conflict**: Same date AND exact same time - booking not allowed
2. **Same Day**: Multiple gigs on same day allowed if different times
3. **Soft Conflict**: Gigs within 2 hours - warning shown but allowed

**Implementation**: Server-side validation in `/server/utils/time-conflicts.ts` checks all user gigs against new booking time with configurable buffer periods.

### Calendar Integration

**Google Calendar OAuth2**:
- Full read/write access to user's Google Calendar
- Two-way sync: Export JamJar gigs to Google, import Google events as gigs
- Token storage encrypted in database
- Automatic token refresh handling

**iCal Support**:
- Generate iCal (.ics) files from user gigs
- Import external iCal files to create gigs
- Uses `ical-generator` and `node-ical` libraries

**Domain Configuration**: Currently forced to use Replit domain for OAuth callbacks until custom domain is properly configured with Google Cloud Console.

## External Dependencies

### Payment Processing
- **Stripe**: Subscription billing, payment collection
- Webhook handling for subscription events
- Customer portal for self-service subscription management

### Email Services
- **SendGrid**: Transactional emails
- Welcome emails for waitlist signups with role-based templates
- Support acknowledgment emails
- Uses template system in `server/email-service.ts`

### File Storage
- **Supabase**: Receipt and document storage
- Public bucket for assets
- Used alongside PostgreSQL for relational data

### Database
- **Neon PostgreSQL**: Serverless PostgreSQL database
- Connection pooling for production performance
- Separate databases for development and production environments
- Environment-specific configuration via `.env.development` and `.env.production`

### Analytics
- **Google Analytics 4**: User behavior tracking
- Page view tracking, conversion events
- Initialized globally in `client/src/lib/analytics`

### Third-Party APIs
- **Google Calendar API**: OAuth2 integration for calendar sync
- **Google People API**: User profile information retrieval

### Development Tools
- **Drizzle Kit**: Database migration generation and management
- **Vite**: Frontend build tool with HMR in development
- **Replit Runtime**: Development environment with custom error overlays

### UI Component Libraries
- **Radix UI**: Accessible component primitives (@radix-ui/react-*)
- **shadcn/ui**: Pre-built component patterns
- **Lucide React**: Icon library
- **Chart.js**: Data visualization for reports
- **Number Flow**: Animated number transitions
- **date-fns**: Date formatting and manipulation

### Form & Validation
- **React Hook Form**: Form state management
- **Zod**: Schema validation
- **@hookform/resolvers**: Integration between React Hook Form and Zod

### Build & Deploy
- **TypeScript**: Type safety across frontend and backend
- **tsx**: TypeScript execution for server
- **PostCSS**: CSS processing with Tailwind
- **Autoprefixer**: CSS vendor prefixing