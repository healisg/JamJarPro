# JamJar Pro - Freelancer Dashboard

## Overview
A comprehensive gig management platform for musicians, providing end-to-end support for financial tracking, booking management, and career insights.

**Stack:**
- React frontend with TypeScript
- Supabase authentication
- Express.js backend
- PostgreSQL database
- Stripe integration for subscriptions
- SendGrid email automation for customer communication
- File upload support for invoices and receipts
- Advanced user activity tracking
- Monthly calendar dashboard integration
- Sophisticated gig scheduling conflict prevention
- Proximity-based gig booking warnings
- Dynamic gig status tracking with date-based categorization

## Project Architecture

### Core Features
- **Dashboard**: Real-time statistics showing gig counts, income, expenses, and pending payments
- **Gig Management**: Complete CRUD operations with conflict detection and Google Calendar integration
- **Expense Tracking**: Categorized expense management with receipt uploads
- **Invoice System**: Professional invoice generation and management with client tracking
- **Calendar Integration**: Export/import functionality with Google Calendar sync
- **User Authentication**: Secure authentication with Supabase
- **Subscription Management**: Stripe-powered subscription system
- **Email Automation**: Professional welcome emails and customer support system

### Database Schema
- **Users**: Core user profiles with subscription status
- **Gigs**: Performance bookings with venue details and payment tracking
- **Expenses**: Categorized expense tracking linked to gigs
- **Activities**: User action logging system
- **Invoices**: Professional billing system with client management

### API Endpoints
- `/api/gigs` - Gig management
- `/api/expenses` - Expense tracking
- `/api/invoices` - Invoice management
- `/api/activities` - User activity logging
- `/api/stats` - Dashboard statistics
- `/api/calendar/*` - Calendar integration
- `/api/waitlist` - Waitlist management with welcome email automation
- `/api/contact` - Customer support contact form with email acknowledgments

## Recent Changes

### September 9, 2025
- **Customer Support Infrastructure with SendGrid Email Automation**: Complete enterprise-grade email communication system
  - SendGrid Integration: Production-ready email service with verified sender identity (hello@jamjarpro.com) and professional error handling
  - Welcome Email Automation: Beautiful branded emails sent automatically when users join waitlist with role-specific messaging
  - Support Acknowledgments: Instant confirmation emails for customer inquiries with 24-hour response commitment
  - Professional Email Templates: HTML and text versions with JamJar Pro branding, responsive design, and consistent styling
  - Email Service Architecture: Non-blocking email sending with graceful error handling and complete audit trail
  - API Enhancement: Enhanced `/api/waitlist` endpoint with automatic welcome email sending
  - Customer Support Endpoint: New `/api/contact` endpoint for support inquiries with email acknowledgment system
  - Enterprise Features: GDPR-compliant unsubscribe handling, comprehensive logging, and production-ready infrastructure
  - Status: Fully operational with verified sender identity - welcome emails and support acknowledgments sending successfully

### September 8, 2025
- **GDPR Compliance Implementation**: Added comprehensive privacy compliance for landing page
  - Privacy Policy: Created dedicated privacy policy page at `/privacy` with full GDPR compliance
  - Consent Management: Added required consent checkboxes to both waitlist forms (hero section and WaitlistForm component)
  - Form Validation: Submit buttons disabled until users provide explicit consent
  - User Rights: Privacy policy covers all GDPR requirements including data access, deletion, and portability rights
  - Legal Text: Clear, professional consent language explaining data usage and user rights
  - Routing: Added privacy policy route accessible to all users without authentication
  - Compliance Features: Explicit consent required, unsubscribe information provided, contact details for data requests
  - Ready for EU market launch with full legal compliance

### August 13, 2025
- **Location Management System Implementation**: Added comprehensive location management with Google Maps integration placeholder
  - Database Schema: Created locations table with venue details, parking info, load-in details, notes, contact information
  - Backend API: Full CRUD operations for location management with user authentication
  - Location Form: Comprehensive form with Map Preview positioned after Venue Information section
  - Location Selector: "Choose Location" functionality for reusing saved venues
  - Gig Integration: Location section added to gig detail page with quick location selection
  - Features: what3words support, parking details, load-in instructions, venue contact management
  - Fixed database schema migration issues that initially prevented gig loading

### August 7, 2025
- **Deployment Build Configuration Fixed**: Resolved production deployment failure due to build directory mismatch
  - Issue: Vite builds to `dist/public/` but production server expects `server/public/`
  - Solution: Created automated build script that copies files to correct location
  - Added `build-for-production.sh` script for automated production builds
  - Added `test-production-setup.js` for build verification
  - Created comprehensive `DEPLOYMENT.md` documentation
  - Protected configuration files prevent direct modification, so solution uses post-build file copying
  - All deployment builds now work correctly with proper file structure

### July 29, 2025
- **Real-Time Updates Fixed for Both Gigs and Expenses**: Resolved critical issue preventing UI updates after create/delete operations 
  - Fixed React Query v5 "Missing queryFn" error by providing explicit queryFn instead of relying on default
  - Implemented direct refetch() calls for immediate UI updates after all operations
  - Fixed date comparison logic causing today's gigs to be miscategorized as "past"
  - Applied same solution pattern to expenses page for consistent behavior
  - All operations (create, edit, delete) now show instant UI changes without page refresh
  - Enhanced debugging with comprehensive console logging for cache operations

- **Mobile Expense Form with Attachments Fixed**: Resolved crash when submitting expenses with receipt attachments
  - Fixed field mapping issue between mobile form (receiptUrl) and API (receipt)
  - Added proper async handling and loading states to prevent button getting stuck
  - Implemented proper dialog closing behavior after successful submission
  - Enhanced error handling and state management for mobile form submissions
  - Receipt capture and attachment functionality now fully operational

### July 28, 2025
- **Invoice System Fully Operational**: Resolved critical issue preventing invoice data display
  - Fixed React Query v5 configuration missing `queryFn` for invoices endpoint
  - Resolved authentication deserialization issues that caused 401 errors on invoice fetching
  - Invoice creation, display, editing, and deletion now fully functional
  - Documents page properly shows all created invoices with real-time updates
  - Enhanced error handling and debugging for future maintenance

### January 6, 2025
- **Manager Tier Subscription Implementation**: Added premium Manager tier for artist-manager collaboration
  - Pricing: £15.99/month (£153.50/yearly) positioned above Pro tier
  - Database Schema: Extended with manager-artist relationships, tasks, messages, documents, and notifications tables
  - Manager Dashboard: Comprehensive collaboration interface with multi-artist overview
  - Features: Up to 10 managed artists, collaborative calendar, financial oversight, task management, communication hub
  - Enhanced Pricing Page: Updated with Manager tier features and professional styling
  - Professional Invoice PDF: Redesigned with Airbnb-style clean typography and organized sections

### December 15, 2024
- **Invoice System Implementation**: Complete invoice management system added
  - Database schema: Created invoices table with comprehensive client and billing fields
  - Backend API: Full CRUD operations with automatic invoice numbering
  - Frontend Interface: Professional invoice creation/management with form validation
  - Navigation: Added invoices section to sidebar and routing
  - Features: Client management, payment terms, tax calculations, status tracking

- **Dashboard Statistics Fix**: Corrected cache invalidation endpoints
  - Fixed gig counting logic to use date-based categorization
  - Ensured real-time updates when adding gigs/expenses
  - Improved "Upcoming" vs "Completed" gig classification

### Previous Features
- Gig conflict detection system with time-based warnings
- Google Calendar integration for import/export
- File upload system for receipts and invoices
- Real-time dashboard with financial metrics
- Stripe subscription management
- User activity tracking

## User Preferences
- Focus on professional-grade invoice functionality
- Prioritize real-time data accuracy in dashboard and immediate UI updates
- Maintain clean, intuitive UI for musicians
- Ensure robust conflict detection for gig scheduling
- Prefer thorough debugging and comprehensive solutions over quick fixes
- Real-time UI updates are critical - all gig operations must show immediate changes

## Technical Decisions
- Using PostgreSQL for production database
- Drizzle ORM for type-safe database operations
- TanStack Query for client-side state management with explicit queryFn to avoid "Missing queryFn" errors
- Shadcn/ui for consistent component library
- Date-based gig categorization over status-based for better UX
- Direct refetch() calls for immediate cache updates instead of relying on invalidation alone