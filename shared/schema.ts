import { pgTable, text, serial, integer, boolean, date, pgEnum, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const gigStatusEnum = pgEnum('gig_status', ['confirmed', 'pending', 'cancelled']);
export const expenseCategoryEnum = pgEnum('expense_category', [
  'travel', 'equipment', 'lodging', 'food', 'marketing', 'transportation', 'merchandise', 'other'
]);
export const paymentStatusEnum = pgEnum('payment_status', ['not_paid', 'deposit_paid', 'fully_paid']);
export const subscriptionStatusEnum = pgEnum('subscription_status', ['free_trial', 'active', 'past_due', 'cancelled']);
export const accountTypeEnum = pgEnum('account_type', ['individual', 'band', 'manager']);
export const invoiceStatusEnum = pgEnum('invoice_status', ['draft', 'sent', 'paid', 'overdue', 'cancelled']);

// Users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  fullName: text("full_name"),
  profileImage: text("profile_image"),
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
});

// Gigs table
export const gigs = pgTable("gigs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  venueName: text("venue_name").notNull(),
  venueAddress: text("venue_address"),
  city: text("city"),
  country: text("country"),
  date: date("date").notNull(),
  time: text("time"),
  amount: numeric("amount"),
  status: gigStatusEnum("status").default('pending'),
  paymentStatus: paymentStatusEnum("payment_status").default('not_paid'),
  invoice: text("invoice"), // Store the file path or URL to the invoice document
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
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
  createdAt: timestamp("created_at").defaultNow(),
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
  
  // File storage
  pdfPath: text("pdf_path"), // Path to generated PDF
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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
});

const baseExpenseSchema = createInsertSchema(expenses).pick({
  title: true,
  date: true,
  category: true,
  gigId: true,
  receipt: true,
  notes: true,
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
  clientName: true,
  clientEmail: true,
  clientAddress: true,
  clientPhone: true,
  issueDate: true,
  dueDate: true,
  paymentTerms: true,
  notes: true,
  status: true,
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
