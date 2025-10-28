# JamJar Pro - Musician Management Platform

## Overview

JamJar Pro is a comprehensive gig management platform designed specifically for freelance musicians. It provides end-to-end support for financial tracking, booking management, calendar integration, and career insights. The application serves as a "digital back office" for musicians who need professional tools to manage their music business but don't see themselves reflected in traditional business software.

The platform targets over 1 million gigging musicians in English-speaking markets, addressing pain points like irregular income tracking, expense management, invoice generation, and booking conflicts. The system combines gig scheduling, financial oversight, and business analytics in a musician-friendly interface.

## Application Status
**Current Stage**: Alpha/MVP - Ready for customer waitlist and testing
**Main Dashboard Route**: `/app` (consolidated from deprecated `/dashboard`)

## Core Features

### Financial Management
- **Dashboard** (`/app`): Real-time financial overview with gig statistics, income tracking, expense summaries, and upcoming gigs calendar
- **Income Tracking** (`/income`): Record and categorize all income sources with date-based filtering and analytics
- **Expense Management** (`/expenses`): Comprehensive expense tracking with receipt uploads, categorization, tax-deductible toggles, and gig associations
- **Budget Planning** (`/budget`): Budget creation and tracking against income/expenses with visual progress indicators
- **Tax Dashboard** (`/taxes`): Year-to-date income, deductible expenses by category, tax health score (0-100), quarterly tax estimates, and expense categorization breakdown

### Gig & Booking Management
- **Gigs** (`/gigs`): Full CRUD operations for performance bookings with venue details, payment tracking, conflict detection, and status management
- **Gig Details** (`/gigs/:id`): Detailed gig view with team members, gear lists, playlists, messages, and financial breakdown
- **Calendar Integration** (`/calendar`): Export/import functionality with iCal support and Google Calendar OAuth2 sync

### Professional Tools
- **Documents** (`/documents`): Invoice generation and management with PDF export, client tracking, and payment status
- **Reports** (`/reports`): Financial analytics with charts, trends, and insights for business planning
- **Profile Management** (`/profile`): User settings, subscription status, payment preferences, and Google Calendar connection

### Premium Features
- **Manager Dashboard** (`/manager-dashboard`): Multi-artist management interface for professional managers (Manager tier)
- **Subscription Management** (`/subscription`): Stripe-powered billing with Free, Pro, and Manager tiers

### Marketing & Support
- **Landing Page** (`/`): Public homepage with waitlist signup, feature showcase, and pricing information
- **Pricing** (`/pricing`): Transparent tier comparison with FAQ
- **Privacy Policy** (`/privacy`): GDPR-compliant privacy documentation
- **Waitlist System**: Email automation with role-based welcome messages via SendGrid

## Recent Changes (October 2025)

### Alpha Launch Preparation
- **GDPR Compliance**: Added privacy policy page with consent checkboxes on all waitlist forms
- **Waitlist System**: Implemented dual waitlist forms (hero section + modal) with analytics tracking
- **Email Automation**: SendGrid integration for welcome emails and support acknowledgments
- **Analytics Integration**: Google Analytics 4 with conversion tracking, page views, and user behavior monitoring
- **Removed Diagrams Feature**: Cleaned up erroneous diagrams page and navigation created by previous agent

### Tax Dashboard Feature (Phase 1 MVP)
- **Tax Dashboard Page** (`/taxes`): Comprehensive tax overview with YTD income, deductible expenses, tax health indicator, and quarterly estimates
- **Tax-Deductible Tracking**: Toggle switches on expense items with "Tax OK" badges and real-time cache invalidation
- **Tax APIs**: GET `/api/taxes/summary`, GET `/api/taxes/quarterly-estimate`, PUT `/api/expenses/:id/tax-deductible`

### UI/UX Enhancements
- **Modern Design System**: Vibrant gradients, colorful stat cards, professional shadows, and consistent typography across all pages
- **Dashboard** (`/app`): Gradient hero, emerald/purple/red/blue stat cards, area charts with gradient fills
- **Reports** (`/reports`): Gray-50 background, rounded-2xl cards, semi-circle pie charts, trend indicators
- **Calendar** (`/calendar`): Modern card design, gradient buttons, improved spacing
- **Documents** (`/documents`): Violet-to-fuchsia gradient buttons, vibrant tab system with icons

### Technical Improvements
- **Routing Consolidation**: Single dashboard route at `/app` (removed deprecated `/dashboard`)
- **React Query Optimization**: Fixed caching bugs with explicit queryFn and proper invalidation
- **Chart Library**: Recharts with gradient fills and semi-circle visualizations (startAngle 180, endAngle 0)
- **Sidebar Navigation**: Dual-layout architecture with DashboardLayout for main app pages

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript for type safety and modern development
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, professional UI components
- **Routing**: Wouter for lightweight client-side navigation
- **State Management**: React Query (@tanstack/react-query) for server state management and caching
- **Form Handling**: React Hook Form with Zod validation for robust form management
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Authentication**: Dual authentication system supporting both traditional session-based auth (Passport.js) and Supabase authentication
- **File Handling**: Multer for invoice and receipt uploads with organized storage
- **API Design**: RESTful endpoints with comprehensive error handling and logging

### Database Design
The schema is built around core entities for musician business management:
- **Users**: Profile management with subscription tracking, Google Calendar integration, and account type (individual/manager)
- **Gigs**: Performance bookings with venue details, payment tracking, status management, and team collaboration
- **Expenses**: Categorized expense tracking with receipt uploads, gig associations, and tax-deductible flags
- **Income**: Income tracking with source categorization and date-based organization
- **Budget**: Budget planning with spending limits and progress tracking
- **Invoices**: Professional billing system with client management and PDF generation
- **Activities**: User action logging for analytics and audit trails
- **Waitlist**: Pre-launch email collection with role tracking and source attribution
- **Tax Profiles**: Future tax configuration settings (Phase 2)

### Core Business Logic
- **Conflict Prevention**: Sophisticated booking conflict detection preventing double-booking at the same time
- **Dynamic Status Tracking**: Date-based gig categorization (upcoming, past, pending)
- **Calendar Integration**: Export/import functionality with Google Calendar sync
- **Financial Analytics**: Real-time dashboard statistics and payment tracking

### Authentication Strategy
The system implements a flexible dual authentication approach:
- Traditional username/password authentication with secure session management
- Supabase integration for modern authentication flows
- JWT token validation for API requests
- Protected routes with middleware for secure access control

### External Integrations
- **Google Analytics 4**: Comprehensive conversion tracking, page views, user behavior analytics, and waitlist signup tracking with privacy-compliant consent management
- **Google Calendar**: OAuth2 integration for bi-directional calendar sync with token refresh
- **Email Services**: Resend for transactional emails including welcome emails, waitlist confirmations, and customer support acknowledgments (via Replit Connector for secure API key management)
- **Payment Processing**: Stripe integration for subscription management with Free, Pro, and Manager tiers
- **File Storage**: Local file system with organized directory structure for invoice and receipt uploads

### Development Environment
- **Database Management**: Separate development and production databases with automated migration scripts
- **Environment Configuration**: Environment-specific settings with secure credential management
- **Build Process**: Optimized production builds with static file serving
- **Development Tools**: Hot reload, error overlays, and comprehensive logging

## Resend Email Configuration

### Email Setup
JamJar Pro uses Resend for transactional emails including:
- Welcome emails for waitlist signups with role-based templates
- Support acknowledgment emails when users contact support
- Future features: Invoice reminders, gig notifications, payment confirmations

**Integration Method**: Replit Connector (recommended)
- Automatic API key management and rotation
- Secure credential storage via Replit infrastructure
- No manual environment variable configuration needed

**Current Configuration**:
- Sender Email: Configured via Resend connector (defaults to `hello@jamjarpro.com`)
- All email links point to: `https://www.jamjarpro.com`
- Templates: Inline HTML with responsive design in `server/email-service.ts`

### Setting Up Resend

1. **Create Resend Account**
   - Sign up at https://resend.com
   - Verify your sending domain (`jamjarpro.com`)
   - Generate an API key from the dashboard

2. **Configure Replit Connector** (Already Set Up)
   - The Resend integration is configured via Replit's native connector
   - API keys are managed securely by Replit
   - No manual environment variables needed

3. **Domain Verification in Resend**
   Add DNS records to verify your domain:
   ```
   Type: TXT
   Name: _resend
   Value: [provided by Resend dashboard]
   
   Type: MX
   Name: @
   Priority: 10
   Value: feedback-smtp.resend.com
   ```

4. **Verify Domain**
   - Wait for DNS propagation (up to 48 hours)
   - Return to Resend dashboard and click "Verify Domain"
   - Once verified, you can send from `hello@jamjarpro.com`

**Benefits of Resend over SendGrid**:
- Simpler API with better developer experience
- No link tracking issues or SSL certificate warnings
- Direct email delivery without URL wrapping
- Built-in email templates support
- Better deliverability rates
- More affordable pricing for startups

**Current Status**: Resend integration active via Replit Connector with automatic credential management

## External Dependencies

### Core Infrastructure
- **Neon Database**: PostgreSQL hosting with connection pooling for production performance
- **Supabase**: Authentication and real-time features with environment-based configuration
- **Stripe**: Subscription billing and payment processing with webhook integration
- **Resend**: Email delivery service for transactional emails (via Replit Connector)

### Development Tools
- **Drizzle Kit**: Database schema management and migrations
- **TSX**: TypeScript execution for server runtime
- **Replit Integration**: Development environment with specialized plugins and banner support

### UI and Styling
- **Radix UI**: Accessible component primitives for complex UI interactions
- **Lucide React**: Icon library for consistent iconography
- **Chart.js**: Data visualization for financial analytics and reporting

### Calendar and Time Management
- **Google APIs**: Calendar integration with OAuth2 authentication
- **Date-fns**: Date manipulation and formatting utilities
- **iCal Generator**: Calendar file generation for cross-platform compatibility

### File and Media Handling
- **Multer**: File upload middleware with type validation and storage management
- **Node-ical**: Calendar file parsing for import functionality