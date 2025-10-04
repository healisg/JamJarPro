# JamJar Pro - Musician Management Platform

## Overview

JamJar Pro is a comprehensive gig management platform designed specifically for freelance musicians. It provides end-to-end support for financial tracking, booking management, calendar integration, and career insights. The application serves as a "digital back office" for musicians who need professional tools to manage their music business but don't see themselves reflected in traditional business software.

The platform targets over 1 million gigging musicians in English-speaking markets, addressing pain points like irregular income tracking, expense management, invoice generation, and booking conflicts. The system combines gig scheduling, financial oversight, and business analytics in a musician-friendly interface.

## Recent Changes (October 2025)

### Tax Dashboard Feature (Phase 1 MVP - October 2025)
- **Tax Dashboard Page** (/taxes): Comprehensive tax overview with year-to-date income, deductible expenses by category, tax health indicator (0-100 score), quarterly tax estimates, and expense categorization breakdown with pie chart visualization
- **Tax-Deductible Expense Tracking**: Added toggle switches to expense list items with emerald green styling, "Tax OK" visual badges, real-time updates across dashboards, and proper cache invalidation for synchronized state
- **Tax Backend APIs**: Three new endpoints for tax calculations (GET /api/taxes/summary for YTD overview, GET /api/taxes/quarterly-estimate for tax calculations, PUT /api/expenses/:id/tax-deductible for toggling status)
- **Database Schema Updates**: Extended expenses table with tax_deductible (boolean, defaults false) and confidence_score (numeric) fields; created tax_profiles table for future tax configuration settings
- **Navigation Integration**: Added "Taxes" link to sidebar with Calculator icon positioned between Reports and Calendar, routed to /taxes page

### UI/UX Enhancements
- **Dashboard Transformation** (/app): Implemented vibrant modern dashboard with gradient hero section, colorful stat cards (emerald-green, purple-indigo, red-pink, blue-cyan), area charts with gradient fills, and semi-circle expense category chart
- **Reports Page Redesign** (/reports): Modern dashboard with gray-50 background, gradient buttons, rounded-2xl cards with shadows, vibrant area charts, semi-circle pie charts, stat cards with trend indicators, and radial bar charts
- **Calendar Page Modernization** (/calendar): Applied Reports page design patterns with modern cards, gradient buttons, improved spacing, and vibrant integrations section while maintaining full calendar sync functionality
- **Documents Page Redesign** (/documents): Modern UI with gray-50 background, gradient action buttons (violet-to-fuchsia), rounded-2xl cards with shadows, vibrant tab system with icons, and professional spacing throughout all invoice and receipt views
- **Consistent Design Language**: All main pages now feature cohesive visual design with vibrant gradients, modern shadows, and professional typography

### Technical Improvements
- **Fixed Expense Data Loading Issue**: Resolved React Query caching bug preventing expense data from loading on dashboard charts by implementing explicit queryFn with proper error handling
- **Sidebar Navigation Fix**: Updated Dashboard button to correctly route to /app instead of deprecated /dashboard
- **Chart Visualizations**: Recharts implementation with gradient fills, semi-circle pie charts (startAngle 180, endAngle 0), and responsive area charts
- **Tax State Management**: Implemented comprehensive React Query cache invalidation across /api/expenses, /api/taxes/summary, and /api/stats for real-time tax status updates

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
- **Users**: Profile management with subscription tracking and Google Calendar integration
- **Gigs**: Performance bookings with venue details, payment tracking, and status management
- **Expenses**: Categorized expense tracking with receipt uploads and gig associations
- **Invoices**: Professional billing system with client management
- **Activities**: User action logging for analytics and audit trails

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
- **Google Analytics 4**: Comprehensive conversion tracking and user behavior analytics with privacy-compliant consent management
- **Google Calendar**: OAuth2 integration for bi-directional calendar sync
- **Email Services**: SendGrid for transactional emails and customer communication
- **Payment Processing**: Stripe integration for subscription management
- **File Storage**: Local file system with organized directory structure for uploads

### Development Environment
- **Database Management**: Separate development and production databases with automated migration scripts
- **Environment Configuration**: Environment-specific settings with secure credential management
- **Build Process**: Optimized production builds with static file serving
- **Development Tools**: Hot reload, error overlays, and comprehensive logging

## External Dependencies

### Core Infrastructure
- **Neon Database**: PostgreSQL hosting with connection pooling for production performance
- **Supabase**: Authentication and real-time features with environment-based configuration
- **Stripe**: Subscription billing and payment processing with webhook integration
- **SendGrid**: Email delivery service for welcome emails and customer support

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