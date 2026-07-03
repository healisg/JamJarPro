import { pgTable, text, serial, integer, boolean, date, pgEnum, timestamp, numeric, varchar, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { sql } from "drizzle-orm";
import { z } from "zod";

// Enums
export const gigStatusEnum = pgEnum('gig_status', ['enquiry', 'offer_made', 'offer_accepted', 'pending_confirmation', 'pending_members', 'awaiting_confirmation', 'confirmed', 'cancelled', 'quote_sent']);
export const quoteStatusEnum = pgEnum('quote_status', ['draft', 'sent', 'accepted', 'declined', 'expired', 'converted']);
export const expenseCategoryEnum = pgEnum('expense_category', [
  'travel', 'equipment', 'lodging', 'food', 'marketing', 'transportation', 'merchandise', 'other'
]);
export const paymentStatusEnum = pgEnum('payment_status', ['not_paid', 'deposit_paid', 'fully_paid']);
export const subscriptionStatusEnum = pgEnum('subscription_status', ['free_trial', 'active', 'past_due', 'cancelled']);
export const subscriptionTierEnum = pgEnum('subscription_tier', ['free', 'pro', 'manager']);
export const accountTypeEnum = pgEnum('account_type', ['individual', 'band', 'manager']);
export const invoiceStatusEnum = pgEnum('invoice_status', ['draft', 'sent', 'paid', 'overdue', 'cancelled', 'merged']);
export const permissionLevelEnum = pgEnum('permission_level', ['view', 'edit', 'admin']);
export const taskStatusEnum = pgEnum('task_status', ['pending', 'in_progress', 'completed', 'cancelled']);
export const messageStatusEnum = pgEnum('message_status', ['sent', 'delivered', 'read']);
export const devLogCategoryEnum = pgEnum('dev_log_category', ['feature', 'bugfix', 'improvement', 'performance', 'ui', 'api', 'database', 'security', 'other']);
export const devLogStatusEnum = pgEnum('dev_log_status', ['draft', 'published', 'archived']);
export const filingStatusEnum = pgEnum('filing_status', ['single', 'married_joint', 'married_separate', 'head_of_household']);
export const paymentMethodTypeEnum = pgEnum('payment_method_type', ['uk_bank', 'iban', 'paypal']);

// Transaction enums — Ledger Spine
export const transactionDirectionEnum = pgEnum('transaction_direction', ['in', 'out']);
export const transactionKindEnum = pgEnum('transaction_kind', ['income', 'expense', 'band_payout', 'dep_payout', 'refund']);
export const transactionSourceEnum = pgEnum('transaction_source', ['manual', 'invoice', 'receipt_ocr', 'stripe', 'import']);
export const transactionStatusEnum = pgEnum('transaction_status', ['draft', 'confirmed', 'reconciled', 'void']);
export const counterpartyTypeEnum = pgEnum('counterparty_type', ['client', 'band_member', 'supplier', 'none']);

// Users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  fullName: text("full_name"),
  profileImage: text("profile_image"),
  // Social login IDs
  googleId: text("google_id").unique(),
  // Profile fields
  phone: text("phone"),
  bio: text("bio"),
  genre: text("genre"),
  website: text("website"),
  accountType: accountTypeEnum("account_type").default('individual'),
  // Payment and subscription fields
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),

  // Google Calendar integration
  googleCalendarConnected: boolean("google_calendar_connected").default(false),
  googleCalendarTokens: text("google_calendar_tokens"),
  googleCalendarSyncEnabled: boolean("google_calendar_sync_enabled").default(false),
  subscriptionTier: subscriptionTierEnum("subscription_tier").default('free'),
  subscriptionStatus: subscriptionStatusEnum("subscription_status").default('free_trial'),
  subscriptionEndDate: date("subscription_end_date"),
  taxId: text("tax_id"),
  paymentEmail: text("payment_email"),
  // Address fields
  address: text("address"),
  city: text("city"),
  state: text("state"),
  zip: text("zip"),
  country: text("country"),
  // Notification preferences (stored as JSON string)
  notificationPreferences: text("notification_preferences"),
  createdAt: timestamp("created_at").defaultNow(),
  // Soft delete - when set, account is pending deletion
  deletedAt: timestamp("deletion_scheduled_at"),
  // Password reset
  passwordResetToken: text("password_reset_token").unique(),
  passwordResetExpires: timestamp("password_reset_expires"),
  // Booking form
  bookingFormEnabled: boolean("booking_form_enabled").default(false),
  bookingFormMessage: text("booking_form_message"),
  // Onboarding
  onboardingDismissed: boolean("onboarding_dismissed").default(false),
  // Public submission link token (for Creative Content Submissions Hub)
  submissionToken: text("submission_token").unique(),
  // Immutable admin flag. NEVER set automatically from user-supplied data
  // (registration, profile updates, OAuth) — it must only be flipped by a
  // controlled, out-of-band action (direct DB update by whoever controls
  // infra). This guarantees admin status can't be self-granted by matching
  // ADMIN_EMAIL at signup or by editing your email afterwards.
  isAdmin: boolean("is_admin").notNull().default(false),
}, (table) => ({
  // Case-insensitive uniqueness at the DB level closes the race-condition /
  // case-variant duplicate-account window that an application-level check
  // alone cannot fully prevent.
  emailLowerUnique: uniqueIndex("users_email_lower_unique").on(sql`lower(${table.email})`),
}));

// Locations table - for reusable venue information
export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  venueName: text("venue_name").notNull(),
  venueAddress: text("venue_address"),
  city: text("city"),
  country: text("country"),
  what3words: text("what3words"),
  parking: text("parking"),
  loadIn: text("load_in"),
  notes: text("notes"),
  venueContact: text("venue_contact"),
  venuePhone: text("venue_phone"),
  venueEmail: text("venue_email"),
  latitude: numeric("latitude"),
  longitude: numeric("longitude"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Clients table
export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Gigs table
export const gigs = pgTable("gigs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  clientId: integer("client_id").references(() => clients.id),
  locationId: integer("location_id").references(() => locations.id), // Reference to reusable location
  title: text("title").notNull(),
  venueName: text("venue_name").notNull(),
  venueAddress: text("venue_address"),
  city: text("city"),
  country: text("country"),
  what3words: text("what3words"),
  parking: text("parking"),
  loadIn: text("load_in"),
  venueContact: text("venue_contact"),
  venuePhone: text("venue_phone"),
  venueEmail: text("venue_email"),
  latitude: numeric("latitude"),
  longitude: numeric("longitude"),
  date: date("date").notNull(),
  endDate: date("end_date"),
  time: text("time"),
  endTime: text("end_time"),
  amount: numeric("amount"),
  status: gigStatusEnum("status").default('enquiry'),
  paymentStatus: paymentStatusEnum("payment_status").default('not_paid'),
  invoice: text("invoice"), // Store the file path or URL to the invoice document
  notes: text("notes"),
  locationNotes: text("location_notes"), // Separate notes for travel/location details
  referralSource: text("referral_source"),
  setlistNotes: text("setlist_notes"), // General setlist notes, possible extras, backup songs
  createdAt: timestamp("created_at").defaultNow(),
  lastReminderSentAt: timestamp("last_reminder_sent_at"),
  reminderCount: integer("reminder_count").default(0),
});

// Expenses table
export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  gigId: integer("gig_id").references(() => gigs.id),
  title: text("title").notNull(),
  amount: numeric("amount").notNull(),
  date: date("date").notNull(),
  category: expenseCategoryEnum("category").default('other'),
  receipt: text("receipt"),
  notes: text("notes"),
  taxDeductible: boolean("tax_deductible").default(true),
  confidenceScore: numeric("confidence_score"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tax Profiles table
export const taxProfiles = pgTable("tax_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  filingStatus: filingStatusEnum("filing_status").default('single'),
  state: text("state"),
  estimatedTaxRate: numeric("estimated_tax_rate").default('0.25'),
  quarterlyEstimateDue: boolean("quarterly_estimate_due").default(true),
  lastYearIncome: numeric("last_year_income"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activities table
export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Invoices table
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  gigId: integer("gig_id").references(() => gigs.id),
  clientId: integer("client_id").references(() => clients.id),
  paymentMethodId: integer("payment_method_id"),
  invoiceNumber: text("invoice_number").notNull().unique(),

  // Client information
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email"),
  clientAddress: text("client_address"),
  clientPhone: text("client_phone"),

  // Invoice details
  issueDate: date("issue_date").notNull(),
  dueDate: date("due_date").notNull(),
  amount: numeric("amount").notNull(),
  taxAmount: numeric("tax_amount").default('0'),
  totalAmount: numeric("total_amount").notNull(),

  // Payment terms and notes
  paymentTerms: text("payment_terms").default('Net 30'),
  notes: text("notes"),

  // Status and tracking
  status: invoiceStatusEnum("status").default('draft'),
  sentDate: timestamp("sent_date"),
  paidDate: timestamp("paid_date"),

  // Online payment fields
  paymentToken: text("payment_token").unique(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeCheckoutSessionId: text("stripe_checkout_session_id"),
  paidViaStripe: boolean("paid_via_stripe").default(false),

  // Merged invoice tracking
  mergedIntoInvoiceId: integer("merged_into_invoice_id"),
  mergedFromInvoiceIds: text("merged_from_invoice_ids"),

  // File storage
  pdfPath: text("pdf_path"), // Path to generated PDF

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Quotes table
export const quotes = pgTable("quotes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  gigId: integer("gig_id").references(() => gigs.id),
  clientId: integer("client_id").references(() => clients.id),
  quoteNumber: text("quote_number").notNull().unique(),
  publicToken: text("public_token").unique(),
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email"),
  clientPhone: text("client_phone"),
  clientAddress: text("client_address"),
  title: text("title").notNull(),
  lineItems: text("line_items").notNull().default('[]'),
  subtotal: numeric("subtotal").notNull().default('0'),
  taxAmount: numeric("tax_amount").notNull().default('0'),
  totalAmount: numeric("total_amount").notNull().default('0'),
  notes: text("notes"),
  validUntil: date("valid_until"),
  status: quoteStatusEnum("status").default('draft'),
  sentDate: timestamp("sent_date"),
  respondedDate: timestamp("responded_date"),
  convertedInvoiceId: integer("converted_invoice_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Manager-Artist invitation status enum
export const invitationStatusEnum = pgEnum('invitation_status', ['pending', 'accepted', 'declined']);

// Manager-Artist Relationships
export const managerArtists = pgTable("manager_artists", {
  id: serial("id").primaryKey(),
  managerId: integer("manager_id").references(() => users.id).notNull(),
  artistId: integer("artist_id").references(() => users.id), // Null until artist accepts
  invitedEmail: text("invited_email").notNull(), // Email of the invited artist
  invitationStatus: invitationStatusEnum("invitation_status").default('pending'),
  invitationToken: text("invitation_token").unique(), // For email invitation links
  permissions: permissionLevelEnum("permissions").default('edit'),
  commissionRate: numeric("commission_rate").default('15'), // Manager's commission percentage
  isActive: boolean("is_active").default(true),
  invitedAt: timestamp("invited_at").defaultNow(),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").defaultNow(),
  // Manual artist entry fields
  isManualEntry: boolean("is_manual_entry").default(false),
  manualArtistName: text("manual_artist_name"),
  manualArtistGenre: text("manual_artist_genre"),
  manualArtistNotes: text("manual_artist_notes"),
});

// Tasks for Manager-Artist collaboration
export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  managerId: integer("manager_id").references(() => users.id).notNull(),
  artistId: integer("artist_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  status: taskStatusEnum("status").default('pending'),
  priority: text("priority").default('medium'), // low, medium, high
  dueDate: date("due_date"),
  assignedTo: text("assigned_to"), // 'manager' or 'artist'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Messages for Manager-Artist communication
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").references(() => users.id).notNull(),
  receiverId: integer("receiver_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  status: messageStatusEnum("status").default('sent'),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Document Repository
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  managerId: integer("manager_id").references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  filePath: text("file_path").notNull(),
  category: text("category").default('general'), // contracts, riders, invoices, receipts, other
  isShared: boolean("is_shared").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Creative Content Submissions Hub
export const submissionTypeEnum = pgEnum('submission_type', ['song', 'score', 'lyrics']);
export const submissionStatusEnum = pgEnum('submission_status', ['pending', 'reviewed', 'approved']);

export const contentSubmissions = pgTable("content_submissions", {
  id: serial("id").primaryKey(),
  managerId: integer("manager_id").references(() => users.id).notNull(),
  submittedByUserId: integer("submitted_by_user_id").references(() => users.id),
  submitterName: text("submitter_name").notNull(),
  submitterEmail: text("submitter_email").notNull(),
  type: submissionTypeEnum("type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  fileUrl: text("file_url"),
  fileName: text("file_name"),
  fileSize: integer("file_size"),
  linkUrl: text("link_url"),
  status: submissionStatusEnum("status").default('pending').notNull(),
  managerNotes: text("manager_notes"),
  isDistributed: boolean("is_distributed").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notifications
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  type: text("type").notNull(), // task, message, gig, invoice, etc.
  isRead: boolean("is_read").default(false),
  actionUrl: text("action_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Services/Offerings table - for reusable services
export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  defaultRate: numeric("default_rate"),
  rateType: text("rate_type").default('per_hour'), // per_hour, per_song, flat_rate
  category: text("category").default('performance'), // performance, setup, travel, etc.
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Gig Services junction table - links services to specific gigs
export const gigServices = pgTable("gig_services", {
  id: serial("id").primaryKey(),
  gigId: integer("gig_id").references(() => gigs.id).notNull(),
  serviceId: integer("service_id").references(() => services.id).notNull(),
  customRate: numeric("custom_rate"), // Override default rate for this gig
  quantity: numeric("quantity").default('1'), // For songs count or hours
  notes: text("notes"),
  includeInInvoice: boolean("include_in_invoice").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Gig Members table
export const gigMembers = pgTable("gig_members", {
  id: serial("id").primaryKey(),
  gigId: integer("gig_id").references(() => gigs.id, { onDelete: "cascade" }).notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  contact: text("contact"),
  status: text("status").notNull().default("confirmed"), // confirmed, pending, declined
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Gig Gear table
export const gigGear = pgTable("gig_gear", {
  id: serial("id").primaryKey(),
  gigId: integer("gig_id").references(() => gigs.id, { onDelete: "cascade" }).notNull(),
  item: text("item").notNull(),
  category: text("category").notNull(), // instruments, audio, lighting, transport, etc.
  status: text("status").notNull().default("needed"), // needed, confirmed, brought, hired
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Gig Playlist table
export const gigPlaylist = pgTable("gig_playlist", {
  id: serial("id").primaryKey(),
  gigId: integer("gig_id").references(() => gigs.id, { onDelete: "cascade" }).notNull(),
  song: text("song").notNull(),
  artist: text("artist"),
  duration: text("duration"), // e.g., "3:45"
  key: text("key"), // Musical key, e.g., "A Major", "C minor"
  tags: text("tags").array(), // Tags like "First Dance", "Encore", "Request"
  referenceLinks: text("reference_links"), // JSON string: [{title: "Lyrics", url: "..."}, {title: "YouTube", url: "..."}]
  orderIndex: integer("order_index").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Gig Messages table
export const gigMessages = pgTable("gig_messages", {
  id: serial("id").primaryKey(),
  gigId: integer("gig_id").references(() => gigs.id, { onDelete: "cascade" }).notNull(),
  message: text("message").notNull(),
  sender: text("sender").notNull(), // name or "system"
  messageType: text("message_type").notNull().default("note"), // note, reminder, client_message, system
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Waitlist table
export const waitlist = pgTable("waitlist", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  role: varchar("role", { length: 50 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  source: varchar("source", { length: 50 }).default("landing_page"),
  referralCode: varchar("referral_code", { length: 16 }).unique(),
  referredBy: integer("referred_by"),
  referralCount: integer("referral_count").default(0).notNull(),
});

// Payment Methods table - for storing bank details, IBAN, PayPal for invoices
export const paymentMethods = pgTable("payment_methods", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  type: paymentMethodTypeEnum("type").notNull(),
  label: text("label").notNull(),
  isDefault: boolean("is_default").default(false),
  accountName: text("account_name"),
  sortCode: text("sort_code"),
  accountNumber: text("account_number"),
  iban: text("iban"),
  bic: text("bic"),
  paypalEmail: text("paypal_email"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Band Members Roster table
export const bandMembers = pgTable("band_members", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  role: text("role").notNull(),
  defaultFee: numeric("default_fee"),
  feeType: text("fee_type").notNull().default("fixed"), // 'fixed' or 'percentage'
  email: text("email"),
  phone: text("phone"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Gig Member Payments table
export const gigMemberPayments = pgTable("gig_member_payments", {
  id: serial("id").primaryKey(),
  gigId: integer("gig_id").notNull().references(() => gigs.id, { onDelete: "cascade" }),
  bandMemberId: integer("band_member_id").references(() => bandMembers.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  role: text("role").notNull(),
  agreedFee: numeric("agreed_fee").notNull().default("0"),
  feeType: text("fee_type").notNull().default("fixed"), // 'fixed' or 'percentage'
  isPaid: boolean("is_paid").notNull().default(false),
  paidDate: timestamp("paid_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Mileage Logs table
export const mileagePurposeEnum = pgEnum('mileage_purpose', ['gig_travel', 'equipment_collection', 'rehearsal', 'meeting', 'other']);

export const mileageLogs = pgTable("mileage_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  gigId: integer("gig_id").references(() => gigs.id),
  date: date("date").notNull(),
  origin: text("origin").notNull(),
  destination: text("destination").notNull(),
  distanceMiles: numeric("distance_miles").notNull(),
  purpose: mileagePurposeEnum("purpose").default('gig_travel'),
  notes: text("notes"),
  allowanceAmount: numeric("allowance_amount").notNull(),
  expenseId: integer("expense_id").references(() => expenses.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Schemas for API validation
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  email: true,
  fullName: true,
});

// Extended user schema for profile updates
export const updateUserProfileSchema = createInsertSchema(users).omit({
  id: true,
  password: true,
  createdAt: true
}).extend({
  // Explicitly add Google Calendar fields to make TypeScript happy
  googleCalendarConnected: z.boolean().optional(),
  googleCalendarTokens: z.string().optional().nullable(),
  googleCalendarSyncEnabled: z.boolean().optional(),
});

const baseGigSchema = createInsertSchema(gigs).pick({
  title: true,
  venueName: true,
  venueAddress: true,
  city: true,
  country: true,
  what3words: true,
  parking: true,
  loadIn: true,
  venueContact: true,
  venuePhone: true,
  venueEmail: true,
  latitude: true,
  longitude: true,
  locationId: true,
  clientId: true,
  date: true,
  time: true,
  status: true,
  paymentStatus: true,
  invoice: true,
  notes: true,
});

// Create a custom schema for gigs that transforms the amount to a number or null
export const insertGigSchema = baseGigSchema.extend({
  // Handle amount as either a number, string that can be parsed to number, or null
  amount: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? null : parsed;
    }),
    z.null()
  ]).optional().nullable(),
}).extend({
  endTime: z.string().optional(),
});

// Location insert schema - omit userId since it's added by the backend from the logged-in user
export const insertLocationSchema = createInsertSchema(locations).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

const baseExpenseSchema = createInsertSchema(expenses).pick({
  title: true,
  date: true,
  category: true,
  gigId: true,
  receipt: true,
  notes: true,
  taxDeductible: true,
  confidenceScore: true,
});

// Create a custom schema for expenses that transforms the amount to a number
export const insertExpenseSchema = baseExpenseSchema.extend({
  // Handle amount as either a number, string that can be parsed to number, or null
  amount: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed; // Use 0 as default for expenses
    }),
    z.null()
  ]).transform(val => val === null ? 0 : val), // Expenses always need an amount
});

export const insertActivitySchema = createInsertSchema(activities).pick({
  action: true,
  entityType: true,
  entityId: true,
  details: true,
});

// Invoice schema for validation
const baseInvoiceSchema = createInsertSchema(invoices).pick({
  gigId: true,
  clientId: true,
  paymentMethodId: true,
  clientName: true,
  clientEmail: true,
  clientAddress: true,
  clientPhone: true,
  issueDate: true,
  dueDate: true,
  paymentTerms: true,
  notes: true,
  status: true,
  paidDate: true,
  paidViaStripe: true,
  stripePaymentIntentId: true,
  stripeCheckoutSessionId: true,
  paymentToken: true,
  sentDate: true,
  mergedIntoInvoiceId: true,
  mergedFromInvoiceIds: true,
});

export const insertInvoiceSchema = baseInvoiceSchema.extend({
  amount: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
    })
  ]),
  taxAmount: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
    })
  ]).optional().default(0),
});

// Payment Method schema for validation
export const insertPaymentMethodSchema = createInsertSchema(paymentMethods).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

// Types for usage in the application
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;

export type Gig = typeof gigs.$inferSelect;
export type InsertGig = z.infer<typeof insertGigSchema>;

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;

// Manager tier types
export type ManagerArtist = typeof managerArtists.$inferSelect;
export type InsertManagerArtist = typeof managerArtists.$inferInsert;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = typeof messages.$inferInsert;

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// Service types
export type Service = typeof services.$inferSelect;
export type InsertService = z.infer<typeof insertServiceSchema>;

export type GigService = typeof gigServices.$inferSelect;

// Location types
export type Location = typeof locations.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type InsertGigService = z.infer<typeof insertGigServiceSchema>;

// Gig management types
export type GigMember = typeof gigMembers.$inferSelect;
export type InsertGigMember = typeof gigMembers.$inferInsert;

export type GigGear = typeof gigGear.$inferSelect;
export type InsertGigGear = typeof gigGear.$inferInsert;

export type GigPlaylist = typeof gigPlaylist.$inferSelect;
export type InsertGigPlaylist = typeof gigPlaylist.$inferInsert;

export type GigMessage = typeof gigMessages.$inferSelect;
export type InsertGigMessage = typeof gigMessages.$inferInsert;

// Waitlist types
export type Waitlist = typeof waitlist.$inferSelect;
export type InsertWaitlist = typeof waitlist.$inferInsert;

// Payment Method types
export type PaymentMethod = typeof paymentMethods.$inferSelect;
export type InsertPaymentMethod = z.infer<typeof insertPaymentMethodSchema>;

// Manager tier schemas for validation
export const insertManagerArtistSchema = createInsertSchema(managerArtists).pick({
  invitedEmail: true,
  permissions: true,
  commissionRate: true,
});

export const insertTaskSchema = createInsertSchema(tasks).pick({
  artistId: true,
  title: true,
  description: true,
  priority: true,
  dueDate: true,
  assignedTo: true,
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  receiverId: true,
  content: true,
});

export const insertDocumentSchema = createInsertSchema(documents).pick({
  title: true,
  description: true,
  fileName: true,
  fileType: true,
  fileSize: true,
  filePath: true,
  category: true,
  isShared: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).pick({
  title: true,
  content: true,
  type: true,
  actionUrl: true,
});

// Content Submission types and schemas
export type ContentSubmission = typeof contentSubmissions.$inferSelect;
export type InsertContentSubmission = typeof contentSubmissions.$inferInsert;

export const insertContentSubmissionSchema = z.object({
  submitterName: z.string().min(1, "Name is required").max(120),
  submitterEmail: z.string().email("Please enter a valid email"),
  type: z.enum(['song', 'score', 'lyrics']),
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional().nullable(),
  linkUrl: z.string()
    .url("Please enter a valid URL")
    .refine((u) => /^https?:\/\//i.test(u), "URL must start with http:// or https://")
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
});

export const updateContentSubmissionSchema = z.object({
  status: z.enum(['pending', 'reviewed', 'approved']).optional(),
  managerNotes: z.string().max(2000).optional().nullable(),
});

// Service schemas
export const insertServiceSchema = createInsertSchema(services).pick({
  name: true,
  description: true,
  rateType: true,
  category: true,
}).extend({
  defaultRate: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
    })
  ]).optional(),
});

export const insertGigServiceSchema = createInsertSchema(gigServices).pick({
  serviceId: true,
  notes: true,
  includeInInvoice: true,
}).extend({
  customRate: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? null : parsed;
    }),
    z.null()
  ]).optional().nullable(),
  quantity: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 1 : parsed;
    })
  ]).optional().default(1),
});

// Gig Members schema
export const insertGigMemberSchema = createInsertSchema(gigMembers).pick({
  name: true,
  role: true,
  contact: true,
  status: true,
  notes: true,
});

// Gig Gear schema
export const insertGigGearSchema = createInsertSchema(gigGear).pick({
  item: true,
  category: true,
  status: true,
  notes: true,
});

// Gig Playlist schema
export const insertGigPlaylistSchema = createInsertSchema(gigPlaylist).pick({
  song: true,
  artist: true,
  duration: true,
  key: true,
  tags: true,
  referenceLinks: true,
  orderIndex: true,
  notes: true,
});

// Gig Messages schema
export const insertGigMessageSchema = createInsertSchema(gigMessages).pick({
  message: true,
  sender: true,
  messageType: true,
});

// Waitlist schema
// Role/source are constrained to a safe character allowlist (letters, numbers,
// spaces, underscores, hyphens) to prevent spreadsheet formula injection and
// other malformed data from ever entering exports/reports.
const safeLabelSchema = z.string()
  .trim()
  .min(1)
  .max(50)
  .regex(/^[A-Za-z0-9 _-]+$/, "Only letters, numbers, spaces, underscores and hyphens are allowed");

export const insertWaitlistSchema = createInsertSchema(waitlist).pick({
  email: true,
  role: true,
  source: true,
}).extend({
  email: z.string().trim().email("Please enter a valid email address").max(255),
  role: safeLabelSchema,
  source: safeLabelSchema.optional(),
  refCode: z.string().trim().max(16).optional(),
});

// Booking enquiry schema (public form submission)
export const insertBookingEnquirySchema = z.object({
  clientName: z.string().min(2, "Name must be at least 2 characters"),
  clientEmail: z.string().email("Please enter a valid email"),
  clientPhone: z.string().optional(),
  eventType: z.string().min(1, "Event type is required"),
  preferredDate: z.string().min(1, "Preferred date is required"),
  venue: z.string().optional(),
  estimatedBudget: z.string().optional(),
  message: z.string().optional(),
});

export type BookingEnquiry = z.infer<typeof insertBookingEnquirySchema>;

// Tax Profile schema
export const insertTaxProfileSchema = createInsertSchema(taxProfiles).pick({
  filingStatus: true,
  state: true,
  quarterlyEstimateDue: true,
}).extend({
  estimatedTaxRate: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0.25 : parsed;
    })
  ]).optional().default(0.25),
  lastYearIncome: z.union([
    z.number(),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? null : parsed;
    }),
    z.null()
  ]).optional().nullable(),
});

export type TaxProfile = typeof taxProfiles.$inferSelect;

// Mileage log schema
export const insertMileageLogSchema = createInsertSchema(mileageLogs).omit({
  id: true,
  userId: true,
  allowanceAmount: true,
  expenseId: true,
  createdAt: true,
}).extend({
  distanceMiles: z.union([
    z.number().positive("Distance must be positive"),
    z.string().transform((val) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
    }),
  ]),
  gigId: z.number().nullable().optional(),
  notes: z.string().optional().nullable(),
});

// Mileage log types
export type MileageLog = typeof mileageLogs.$inferSelect;
export type InsertMileageLog = z.infer<typeof insertMileageLogSchema>;

export type InsertTaxProfile = z.infer<typeof insertTaxProfileSchema>;

// Client schema and types
export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export type Client = typeof clients.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;

// Quote line item type
export interface QuoteLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

// Quote schema and types
export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  userId: true,
  quoteNumber: true,
  publicToken: true,
  sentDate: true,
  respondedDate: true,
  convertedInvoiceId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  subtotal: z.union([z.number(), z.string().transform(v => parseFloat(v) || 0)]).optional().default(0),
  taxAmount: z.union([z.number(), z.string().transform(v => parseFloat(v) || 0)]).optional().default(0),
  totalAmount: z.union([z.number(), z.string().transform(v => parseFloat(v) || 0)]).optional().default(0),
  gigId: z.number().nullable().optional(),
  clientId: z.number().nullable().optional(),
  validUntil: z.string().nullable().optional(),
});

export type Quote = typeof quotes.$inferSelect;

// Band member roster types
export type BandMember = typeof bandMembers.$inferSelect;
export type InsertBandMember = typeof bandMembers.$inferInsert;

export const insertBandMemberSchema = createInsertSchema(bandMembers).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  defaultFee: z.union([
    z.number(),
    z.string().transform(v => { const n = parseFloat(v); return isNaN(n) ? null : n; }),
    z.null()
  ]).optional().nullable(),
  feeType: z.enum(["fixed", "percentage"]).default("fixed"),
});

// Gig member payment types
export type GigMemberPayment = typeof gigMemberPayments.$inferSelect;
export type InsertGigMemberPayment = typeof gigMemberPayments.$inferInsert;

export const insertGigMemberPaymentSchema = createInsertSchema(gigMemberPayments).omit({
  id: true,
  gigId: true,
  createdAt: true,
}).extend({
  agreedFee: z.union([
    z.number(),
    z.string().transform(v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; })
  ]).default(0),
  feeType: z.enum(["fixed", "percentage"]).default("fixed"),
  bandMemberId: z.number().nullable().optional(),
  isPaid: z.boolean().default(false),
  paidDate: z.union([z.string(), z.null()]).optional().nullable(),
  notes: z.string().optional().nullable(),
});
export type InsertQuote = z.infer<typeof insertQuoteSchema>;

// ─── Ledger Spine — Transactions table ───────────────────────────────────────
// All monetary values stored as integer pence (GBP minor units).
// taxYear derived server-side using 6 April UK boundary — never trust the client.
// Soft-delete only: status = 'void'. Hard deletes are prohibited.
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  gigId: integer("gig_id").references(() => gigs.id),
  direction: transactionDirectionEnum("direction").notNull(), // 'in' | 'out'
  kind: transactionKindEnum("kind").notNull(),
  category: text("category").notNull(), // HMRC bucket key from hmrcCategories.ts
  amountMinor: integer("amount_minor").notNull(), // pence
  currency: text("currency").notNull().default("GBP"),
  txnDate: date("txn_date").notNull(),
  taxYear: text("tax_year").notNull(), // e.g. "2025-26"
  description: text("description"),
  counterpartyType: counterpartyTypeEnum("counterparty_type").notNull().default("none"),
  counterpartyId: integer("counterparty_id"), // clientId or bandMemberId
  source: transactionSourceEnum("source").notNull().default("manual"),
  receiptUrl: text("receipt_url"),
  invoiceId: integer("invoice_id").references(() => invoices.id),
  needsCategoryReview: boolean("needs_category_review").notNull().default(false),
  reviewReason: text("review_reason"),
  status: transactionStatusEnum("status").notNull().default("confirmed"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = typeof transactions.$inferInsert;

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  txnDate: z.string(),
  taxYear: z.string().optional(),
  gigId: z.number().nullable().optional(),
  invoiceId: z.number().nullable().optional(),
  counterpartyId: z.number().nullable().optional(),
  amountMinor: z.number().int().positive("Amount must be a positive integer (pence)"),
});