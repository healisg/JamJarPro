import {
  users,
  gigs,
  expenses,
  activities,
  invoices,
  type User,
  type UpsertUser,
  type InsertUser,
  type Gig,
  type InsertGig,
  type Expense,
  type InsertExpense,
  type Activity,
  type InsertActivity,
  type Invoice,
  type InsertInvoice,
} from "@shared/schema";
import { db } from "./db";
import { eq, sql, desc, and, sum, count } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Multi-Provider Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  // Other user operations
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User>;
  updateStripeCustomerId(id: string, customerId: string): Promise<User>;
  updateUserStripeInfo(id: string, data: {
    stripeCustomerId?: string,
    stripeSubscriptionId?: string,
    subscriptionStatus?: string,
    subscriptionEndDate?: Date
  }): Promise<User>;
  
  // Gig operations
  getGigById(id: number): Promise<Gig | undefined>;
  getGigsByUserId(userId: string): Promise<Gig[]>;
  createGig(gig: InsertGig & { userId: string }): Promise<Gig>;
  updateGig(id: number, data: Partial<InsertGig>): Promise<Gig>;
  deleteGig(id: number): Promise<void>;
  getPendingGigCount(userId: string): Promise<number>;
  getGigCount(userId: string): Promise<number>;
  getPendingPayments(userId: string): Promise<number>;
  
  // Expense operations
  getExpenseById(id: number): Promise<Expense | undefined>;
  getExpensesByUserId(userId: string): Promise<Expense[]>;
  getExpensesByGigId(gigId: number): Promise<Expense[]>;
  createExpense(expense: InsertExpense & { userId: string }): Promise<Expense>;
  updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;
  getTotalExpenses(userId: string): Promise<number>;
  
  // Activity operations
  createActivity(activity: InsertActivity & { userId: string }): Promise<Activity>;
  getActivitiesByUserId(userId: string): Promise<Activity[]>;
  
  // Invoice operations
  getInvoiceById(id: number): Promise<Invoice | undefined>;
  getInvoicesByUserId(userId: string): Promise<Invoice[]>;
  getInvoicesByGigId(gigId: number): Promise<Invoice[]>;
  createInvoice(invoice: InsertInvoice & { userId: string }): Promise<Invoice>;
  updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice>;
  deleteInvoice(id: number): Promise<void>;
  generateInvoiceNumber(userId: string): Promise<string>;
  
  // Financial operations
  getTotalIncome(userId: string): Promise<number>;
  
  // Session store
  sessionStore: session.SessionStore;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.SessionStore;

  constructor() {
    const pgStore = connectPg(session);
    this.sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      ttl: 7 * 24 * 60 * 60 * 1000, // 1 week
      tableName: "sessions",
    });
  }

  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Other user operations
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateStripeCustomerId(id: string, customerId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ stripeCustomerId: customerId, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserStripeInfo(id: string, data: {
    stripeCustomerId?: string,
    stripeSubscriptionId?: string,
    subscriptionStatus?: string,
    subscriptionEndDate?: Date
  }): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Gig operations
  async getGigById(id: number): Promise<Gig | undefined> {
    const [gig] = await db.select().from(gigs).where(eq(gigs.id, id));
    return gig;
  }

  async getGigsByUserId(userId: string): Promise<Gig[]> {
    return await db
      .select()
      .from(gigs)
      .where(eq(gigs.userId, userId))
      .orderBy(desc(gigs.date));
  }

  async createGig(gigData: InsertGig & { userId: string }): Promise<Gig> {
    const [gig] = await db
      .insert(gigs)
      .values(gigData)
      .returning();
    return gig;
  }

  async updateGig(id: number, data: Partial<InsertGig>): Promise<Gig> {
    const [gig] = await db
      .update(gigs)
      .set(data)
      .where(eq(gigs.id, id))
      .returning();
    return gig;
  }

  async deleteGig(id: number): Promise<void> {
    await db.delete(gigs).where(eq(gigs.id, id));
  }

  async getPendingGigCount(userId: string): Promise<number> {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    const [result] = await db
      .select({ count: count() })
      .from(gigs)
      .where(
        and(
          eq(gigs.userId, userId),
          sql`${gigs.date} >= ${today}`
        )
      );
    
    return result.count;
  }

  async getGigCount(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(gigs)
      .where(eq(gigs.userId, userId));
    
    return result.count;
  }

  async getPendingPayments(userId: string): Promise<number> {
    const unpaidGigs = await db
      .select({ amount: gigs.amount })
      .from(gigs)
      .where(
        and(
          eq(gigs.userId, userId),
          eq(gigs.paymentStatus, 'not_paid')
        )
      );
    
    return unpaidGigs.reduce((total, gig) => {
      const amount = parseFloat(gig.amount || '0');
      return total + amount;
    }, 0);
  }

  // Expense operations
  async getExpenseById(id: number): Promise<Expense | undefined> {
    const [expense] = await db.select().from(expenses).where(eq(expenses.id, id));
    return expense;
  }

  async getExpensesByUserId(userId: string): Promise<Expense[]> {
    return await db
      .select()
      .from(expenses)
      .where(eq(expenses.userId, userId))
      .orderBy(desc(expenses.date));
  }

  async getExpensesByGigId(gigId: number): Promise<Expense[]> {
    return await db
      .select()
      .from(expenses)
      .where(eq(expenses.gigId, gigId))
      .orderBy(desc(expenses.date));
  }

  async createExpense(expenseData: InsertExpense & { userId: string }): Promise<Expense> {
    const [expense] = await db
      .insert(expenses)
      .values(expenseData)
      .returning();
    return expense;
  }

  async updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense> {
    const [expense] = await db
      .update(expenses)
      .set(data)
      .where(eq(expenses.id, id))
      .returning();
    return expense;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  async getTotalExpenses(userId: string): Promise<number> {
    const [result] = await db
      .select({ total: sum(sql`CAST(${expenses.amount} AS NUMERIC)`) })
      .from(expenses)
      .where(eq(expenses.userId, userId));
    
    return parseFloat(result.total || '0');
  }

  // Activity operations
  async createActivity(activityData: InsertActivity & { userId: string }): Promise<Activity> {
    const [activity] = await db
      .insert(activities)
      .values(activityData)
      .returning();
    return activity;
  }

  async getActivitiesByUserId(userId: string): Promise<Activity[]> {
    return await db
      .select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.createdAt));
  }

  // Invoice operations
  async getInvoiceById(id: number): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async getInvoicesByUserId(userId: string): Promise<Invoice[]> {
    return await db
      .select()
      .from(invoices)
      .where(eq(invoices.userId, userId))
      .orderBy(desc(invoices.issueDate));
  }

  async getInvoicesByGigId(gigId: number): Promise<Invoice[]> {
    return await db
      .select()
      .from(invoices)
      .where(eq(invoices.gigId, gigId))
      .orderBy(desc(invoices.issueDate));
  }

  async createInvoice(invoiceData: InsertInvoice & { userId: string }): Promise<Invoice> {
    const invoiceNumber = await this.generateInvoiceNumber(invoiceData.userId);
    
    const [invoice] = await db
      .insert(invoices)
      .values({
        ...invoiceData,
        invoiceNumber,
        totalAmount: (invoiceData.amount + (invoiceData.taxAmount || 0)).toString(),
      })
      .returning();
    return invoice;
  }

  async updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice> {
    const [invoice] = await db
      .update(invoices)
      .set({
        ...data,
        totalAmount: data.amount && data.taxAmount 
          ? (data.amount + data.taxAmount).toString()
          : undefined,
        updatedAt: new Date(),
      })
      .where(eq(invoices.id, id))
      .returning();
    return invoice;
  }

  async deleteInvoice(id: number): Promise<void> {
    await db.delete(invoices).where(eq(invoices.id, id));
  }

  async generateInvoiceNumber(userId: string): Promise<string> {
    const [result] = await db
      .select({ count: count() })
      .from(invoices)
      .where(eq(invoices.userId, userId));
    
    const invoiceCount = result.count + 1;
    const year = new Date().getFullYear();
    return `INV-${year}-${invoiceCount.toString().padStart(4, '0')}`;
  }

  // Financial operations
  async getTotalIncome(userId: string): Promise<number> {
    const paidGigs = await db
      .select({ amount: gigs.amount })
      .from(gigs)
      .where(
        and(
          eq(gigs.userId, userId),
          eq(gigs.paymentStatus, 'fully_paid')
        )
      );
    
    return paidGigs.reduce((total, gig) => {
      const amount = parseFloat(gig.amount || '0');
      return total + amount;
    }, 0);
  }
}

export const storage = new DatabaseStorage();