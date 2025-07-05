# JamJar Pro - Freelancer Dashboard

## Overview
A comprehensive gig management platform for musicians, providing end-to-end support for financial tracking, booking management, and career insights.

**Stack:**
- React frontend with TypeScript
- Replit Authentication (migrated from Supabase)
- Express.js backend
- PostgreSQL database with string-based user IDs
- Stripe integration for subscriptions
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

## Recent Changes

### January 5, 2025
- **Major Authentication System Migration**: Completed full migration from Supabase to Replit Auth
  - Updated database schema to support string-based user IDs, migrating all tables from integer to varchar user_id columns
  - Created comprehensive Replit Auth infrastructure including server-side authentication, client-side hooks, and session management
  - Updated all route handlers and storage layer to work with new authentication system
  - Created sessions table and updated foreign key constraints across all database tables
  - Updated client-side App.tsx to integrate with new Replit Auth system, removing old AuthProvider
  - Cleared existing data during migration to ensure consistency with new auth system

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
- Prioritize real-time data accuracy in dashboard
- Maintain clean, intuitive UI for musicians
- Ensure robust conflict detection for gig scheduling

## Technical Decisions
- Using PostgreSQL for production database
- Drizzle ORM for type-safe database operations
- TanStack Query for client-side state management
- Shadcn/ui for consistent component library
- Date-based gig categorization over status-based for better UX