import { users, expenses, gigs, activities, invoices } from "@shared/schema";
import { 
  User, 
  InsertUser,
  Gig,
  InsertGig,
  Expense,
  InsertExpense,
  Activity,
  InsertActivity,
  Invoice,
  InsertInvoice
} from "@shared/schema";
import * as session from "express-session";
import { db } from "./db";
import { eq, and, desc, asc, sql } from "drizzle-orm";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);
const PostgresSessionStore = connectPg(session);

// Storage interface
export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsernameOrEmail(identifier: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<InsertUser>): Promise<User>;
  updateStripeCustomerId(id: number, customerId: string): Promise<User>;
  updateUserStripeInfo(id: number, data: {
    stripeCustomerId?: string,
    stripeSubscriptionId?: string,
    subscriptionStatus?: string,
    subscriptionEndDate?: Date
  }): Promise<User>;

  // Gig methods
  getGigById(id: number): Promise<Gig | undefined>;
  getGigsByUserId(userId: number): Promise<Gig[]>;
  createGig(gig: InsertGig & { userId: number }): Promise<Gig>;
  updateGig(id: number, data: Partial<InsertGig>): Promise<Gig>;
  deleteGig(id: number): Promise<void>;
  getPendingGigCount(userId: number): Promise<number>;
  getGigCount(userId: number): Promise<number>;
  getPendingPayments(userId: number): Promise<number>;

  // Expense methods
  getExpenseById(id: number): Promise<Expense | undefined>;
  getExpensesByUserId(userId: number): Promise<Expense[]>;
  getExpensesByGigId(gigId: number): Promise<Expense[]>;
  createExpense(expense: InsertExpense & { userId: number }): Promise<Expense>;
  updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;
  getTotalExpenses(userId: number): Promise<number>;

  // Activity methods
  createActivity(activity: InsertActivity & { userId: number }): Promise<Activity>;
  getActivitiesByUserId(userId: number): Promise<Activity[]>;

  // Invoice methods
  getInvoiceById(id: number): Promise<Invoice | undefined>;
  getInvoicesByUserId(userId: number): Promise<Invoice[]>;
  getInvoicesByGigId(gigId: number): Promise<Invoice[]>;
  createInvoice(invoice: InsertInvoice & { userId: number }): Promise<Invoice>;
  updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice>;
  deleteInvoice(id: number): Promise<void>;
  generateInvoiceNumber(userId: number): Promise<string>;

  // Financial methods
  getTotalIncome(userId: number): Promise<number>;

  // Session store
  sessionStore: session.SessionStore;
}

// Memory Storage Implementation
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private gigs: Map<number, Gig>;
  private expenses: Map<number, Expense>;
  private activities: Map<number, Activity>;
  private invoices: Map<number, Invoice>;
  private userIdCounter: number;
  private gigIdCounter: number;
  private expenseIdCounter: number;
  private activityIdCounter: number;
  private invoiceIdCounter: number;
  sessionStore: session.SessionStore;

  constructor() {
    this.users = new Map();
    this.gigs = new Map();
    this.expenses = new Map();
    this.activities = new Map();
    this.invoices = new Map();
    this.userIdCounter = 1;
    this.gigIdCounter = 1;
    this.expenseIdCounter = 1;
    this.activityIdCounter = 1;
    this.invoiceIdCounter = 1;
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000 // 24 hours
    });
  }

  // User Methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      user => user.username === username
    );
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      user => user.email === email
    );
  }

  async getUserByUsernameOrEmail(identifier: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      user => user.username === identifier || user.email === identifier
    );
  }

  async createUser(userData: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const createdAt = new Date();

    const user: User = {
      id,
      ...userData,
      profileImage: null,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      subscriptionStatus: 'free_trial',
      subscriptionEndDate: null,
      createdAt
    };

    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error('User not found');

    const updatedUser = { ...user, ...data };
    this.users.set(id, updatedUser);

    return updatedUser;
  }

  async updateStripeCustomerId(id: number, customerId: string): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error('User not found');

    const updatedUser = { ...user, stripeCustomerId: customerId };
    this.users.set(id, updatedUser);

    return updatedUser;
  }

  async updateUserStripeInfo(id: number, data: {
    stripeCustomerId?: string,
    stripeSubscriptionId?: string,
    subscriptionStatus?: string,
    subscriptionEndDate?: Date
  }): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error('User not found');

    const updatedUser = { ...user, ...data };
    this.users.set(id, updatedUser);

    return updatedUser;
  }

  // Gig Methods
  async getGigById(id: number): Promise<Gig | undefined> {
    return this.gigs.get(id);
  }

  async getGigsByUserId(userId: number): Promise<Gig[]> {
    return Array.from(this.gigs.values()).filter(
      gig => gig.userId === userId
    );
  }

  async createGig(gigData: InsertGig & { userId: number }): Promise<Gig> {
    const id = this.gigIdCounter++;
    const createdAt = new Date();

    const gig: Gig = {
      id,
      ...gigData,
      createdAt
    };

    this.gigs.set(id, gig);
    return gig;
  }

  async updateGig(id: number, data: Partial<InsertGig>): Promise<Gig> {
    const gig = await this.getGigById(id);
    if (!gig) throw new Error('Gig not found');

    const updatedGig = { ...gig, ...data };
    this.gigs.set(id, updatedGig);

    return updatedGig;
  }

  async deleteGig(id: number): Promise<void> {
    // Delete associated expenses first
    const expensesToDelete = await this.getExpensesByGigId(id);
    for (const expense of expensesToDelete) {
      await this.deleteExpense(expense.id);
    }

    this.gigs.delete(id);
  }

  async getPendingGigCount(userId: number): Promise<number> {
    const userGigs = await this.getGigsByUserId(userId);
    const now = new Date();
    return userGigs.filter(gig => new Date(gig.date) > now).length;
  }

  async getGigCount(userId: number): Promise<number> {
    const userGigs = await this.getGigsByUserId(userId);
    const now = new Date();
    return userGigs.filter(gig => new Date(gig.date) <= now).length;
  }

  async getPendingPayments(userId: number): Promise<number> {
    const userGigs = await this.getGigsByUserId(userId);
    const pendingPaymentGigs = userGigs.filter(
      gig => gig.paymentStatus !== 'fully_paid' && gig.amount != null
    );

    return pendingPaymentGigs.reduce((total, gig) => {
      return total + Number(gig.amount || 0);
    }, 0);
  }

  // Expense Methods
  async getExpenseById(id: number): Promise<Expense | undefined> {
    return this.expenses.get(id);
  }

  async getExpensesByUserId(userId: number): Promise<Expense[]> {
    return Array.from(this.expenses.values()).filter(
      expense => expense.userId === userId
    );
  }

  async getExpensesByGigId(gigId: number): Promise<Expense[]> {
    return Array.from(this.expenses.values()).filter(
      expense => expense.gigId === gigId
    );
  }

  async createExpense(expenseData: InsertExpense & { userId: number }): Promise<Expense> {
    const id = this.expenseIdCounter++;
    const createdAt = new Date();

    const expense: Expense = {
      id,
      ...expenseData,
      createdAt
    };

    this.expenses.set(id, expense);
    return expense;
  }

  async updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense> {
    const expense = await this.getExpenseById(id);
    if (!expense) throw new Error('Expense not found');

    const updatedExpense = { ...expense, ...data };
    this.expenses.set(id, updatedExpense);

    return updatedExpense;
  }

  async deleteExpense(id: number): Promise<void> {
    this.expenses.delete(id);
  }

  async getTotalExpenses(userId: number): Promise<number> {
    const userExpenses = await this.getExpensesByUserId(userId);
    return userExpenses.reduce((total, expense) => {
      return total + Number(expense.amount || 0);
    }, 0);
  }

  // Activity Methods
  async createActivity(activityData: InsertActivity & { userId: number }): Promise<Activity> {
    const id = this.activityIdCounter++;
    const createdAt = new Date();

    const activity: Activity = {
      id,
      ...activityData,
      createdAt
    };

    this.activities.set(id, activity);
    return activity;
  }

  async getActivitiesByUserId(userId: number): Promise<Activity[]> {
    return Array.from(this.activities.values())
      .filter(activity => activity.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // Invoice Methods
  async getInvoiceById(id: number): Promise<Invoice | undefined> {
    return this.invoices.get(id);
  }

  async getInvoicesByUserId(userId: number): Promise<Invoice[]> {
    return Array.from(this.invoices.values()).filter(
      invoice => invoice.userId === userId
    );
  }

  async getInvoicesByGigId(gigId: number): Promise<Invoice[]> {
    return Array.from(this.invoices.values()).filter(
      invoice => invoice.gigId === gigId
    );
  }

  async createInvoice(invoiceData: InsertInvoice & { userId: number }): Promise<Invoice> {
    const id = this.invoiceIdCounter++;
    const createdAt = new Date();
    const updatedAt = new Date();

    // Generate invoice number if not provided
    const invoiceNumber = invoiceData.invoiceNumber || await this.generateInvoiceNumber(invoiceData.userId);

    // Calculate total amount
    const amount = Number(invoiceData.amount || 0);
    const taxAmount = Number(invoiceData.taxAmount || 0);
    const totalAmount = amount + taxAmount;

    const invoice: Invoice = {
      id,
      userId: invoiceData.userId,
      gigId: invoiceData.gigId || null,
      invoiceNumber,
      clientName: invoiceData.clientName,
      clientEmail: invoiceData.clientEmail || null,
      clientAddress: invoiceData.clientAddress || null,
      clientPhone: invoiceData.clientPhone || null,
      issueDate: invoiceData.issueDate,
      dueDate: invoiceData.dueDate,
      amount: amount.toString(),
      taxAmount: taxAmount.toString(),
      totalAmount: totalAmount.toString(),
      paymentTerms: invoiceData.paymentTerms || 'Net 30',
      notes: invoiceData.notes || null,
      status: invoiceData.status || 'draft',
      sentDate: null,
      paidDate: null,
      pdfPath: null,
      createdAt,
      updatedAt,
    };

    this.invoices.set(id, invoice);
    return invoice;
  }

  async updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice> {
    const existingInvoice = this.invoices.get(id);
    if (!existingInvoice) {
      throw new Error("Invoice not found");
    }

    const updatedAt = new Date();
    const updatedInvoice: Invoice = {
      ...existingInvoice,
      ...data,
      updatedAt,
    };

    this.invoices.set(id, updatedInvoice);
    return updatedInvoice;
  }

  async deleteInvoice(id: number): Promise<void> {
    this.invoices.delete(id);
  }

  async generateInvoiceNumber(userId: number): Promise<string> {
    const userInvoices = await this.getInvoicesByUserId(userId);
    const invoiceCount = userInvoices.length + 1;
    const year = new Date().getFullYear();
    return `INV-${year}-${invoiceCount.toString().padStart(4, '0')}`;
  }

  // Financial Methods
  async getTotalIncome(userId: number): Promise<number> {
    const userGigs = await this.getGigsByUserId(userId);
    const completedGigs = userGigs.filter(
      gig => gig.status === 'confirmed' && gig.amount != null
    );

    return completedGigs.reduce((total, gig) => {
      return total + Number(gig.amount || 0);
    }, 0);
  }
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  sessionStore: session.SessionStore;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
      // Optimize for faster session operations
      tableName: 'session',
      ttl: 60 * 60 * 24 * 7, // 7 days
      // Use connection pooling for better performance
      conString: undefined // Use existing pool
    });
  }

  // User Methods
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByUsernameOrEmail(identifier: string): Promise<User | undefined> {
    const [user] = await db.select().from(users)
      .where(sql`${users.username} = ${identifier} OR ${users.email} = ${identifier}`);
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values({
      ...userData,
      subscriptionStatus: 'free_trial'
    }).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }

  async updateStripeCustomerId(id: number, customerId: string): Promise<User> {
    const [user] = await db.update(users)
      .set({ stripeCustomerId: customerId })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserStripeInfo(id: number, data: {
    stripeCustomerId?: string,
    stripeSubscriptionId?: string,
    subscriptionStatus?: 'free_trial' | 'active' | 'past_due' | 'cancelled',
    subscriptionEndDate?: Date
  }): Promise<User> {
    const [user] = await db.update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Gig Methods
  async getGigById(id: number): Promise<Gig | undefined> {
    const [gig] = await db.select().from(gigs).where(eq(gigs.id, id));
    return gig;
  }

  async getGigsByUserId(userId: number): Promise<Gig[]> {
    return db.select().from(gigs).where(eq(gigs.userId, userId));
  }

  async createGig(gigData: InsertGig & { userId: number }): Promise<Gig> {
    const [gig] = await db.insert(gigs).values(gigData).returning();
    return gig;
  }

  async updateGig(id: number, data: Partial<InsertGig>): Promise<Gig> {
    const [gig] = await db.update(gigs).set(data).where(eq(gigs.id, id)).returning();
    return gig;
  }

  async deleteGig(id: number): Promise<void> {
    // Delete associated expenses first
    await db.delete(expenses).where(eq(expenses.gigId, id));
    // Delete the gig
    await db.delete(gigs).where(eq(gigs.id, id));
  }

  async getPendingGigCount(userId: number): Promise<number> {
    const userGigs = await db.select()
      .from(gigs)
      .where(eq(gigs.userId, userId));

    const now = new Date();
    return userGigs.filter(gig => new Date(gig.date) > now).length;
  }

  async getGigCount(userId: number): Promise<number> {
    const userGigs = await db.select()
      .from(gigs)
      .where(eq(gigs.userId, userId));

    const now = new Date();
    return userGigs.filter(gig => new Date(gig.date) <= now).length;
  }

  async getPendingPayments(userId: number): Promise<number> {
    const pendingGigs = await db.select()
      .from(gigs)
      .where(and(
        eq(gigs.userId, userId),
        eq(gigs.paymentStatus, 'not_paid')
      ));

    return pendingGigs.reduce((total, gig) => {
      return total + Number(gig.amount || 0);
    }, 0);
  }

  // Expense Methods
  async getExpenseById(id: number): Promise<Expense | undefined> {
    const [expense] = await db.select().from(expenses).where(eq(expenses.id, id));
    return expense;
  }

  async getExpensesByUserId(userId: number): Promise<Expense[]> {
    return db.select().from(expenses).where(eq(expenses.userId, userId));
  }

  async getExpensesByGigId(gigId: number): Promise<Expense[]> {
    return db.select().from(expenses).where(eq(expenses.gigId, gigId));
  }

  async createExpense(expenseData: InsertExpense & { userId: number }): Promise<Expense> {
    const [expense] = await db.insert(expenses).values(expenseData).returning();
    return expense;
  }

  async updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense> {
    const [expense] = await db.update(expenses).set(data).where(eq(expenses.id, id)).returning();
    return expense;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  async getTotalExpenses(userId: number): Promise<number> {
    const userExpenses = await this.getExpensesByUserId(userId);
    return userExpenses.reduce((total, expense) => {
      return total + Number(expense.amount || 0);
    }, 0);
  }

  // Activity Methods
  async createActivity(activityData: InsertActivity & { userId: number }): Promise<Activity> {
    const [activity] = await db.insert(activities).values(activityData).returning();
    return activity;
  }

  async getActivitiesByUserId(userId: number): Promise<Activity[]> {
    return db.select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.createdAt));
  }

  // Invoice Methods
  async getInvoiceById(id: number): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async getInvoicesByUserId(userId: number): Promise<Invoice[]> {
    return db.select()
      .from(invoices)
      .where(eq(invoices.userId, userId))
      .orderBy(desc(invoices.createdAt));
  }

  async getInvoicesByGigId(gigId: number): Promise<Invoice[]> {
    return db.select()
      .from(invoices)
      .where(eq(invoices.gigId, gigId));
  }

  async createInvoice(invoiceData: InsertInvoice & { userId: number }): Promise<Invoice> {
    // Generate invoice number if not provided
    const invoiceNumber = await this.generateInvoiceNumber(invoiceData.userId);

    // Calculate total amount
    const amount = Number(invoiceData.amount || 0);
    const taxAmount = Number(invoiceData.taxAmount || 0);
    const totalAmount = amount + taxAmount;

    const [invoice] = await db.insert(invoices).values({
      ...invoiceData,
      invoiceNumber,
      amount: amount.toString(),
      taxAmount: taxAmount.toString(),
      totalAmount: totalAmount.toString(),
    }).returning();

    return invoice;
  }

  async updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice> {
    const [invoice] = await db.update(invoices)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(invoices.id, id))
      .returning();

    return invoice;
  }

  async deleteInvoice(id: number): Promise<void> {
    await db.delete(invoices).where(eq(invoices.id, id));
  }

  async generateInvoiceNumber(userId: number): Promise<string> {
    const userInvoices = await this.getInvoicesByUserId(userId);
    const invoiceCount = userInvoices.length + 1;
    const year = new Date().getFullYear();
    return `INV-${year}-${invoiceCount.toString().padStart(4, '0')}`;
  }

  // Financial Methods
  async getTotalIncome(userId: number): Promise<number> {
    const confirmedGigs = await db.select()
      .from(gigs)
      .where(and(
        eq(gigs.userId, userId),
        eq(gigs.status, 'confirmed')
      ));

    return confirmedGigs.reduce((total, gig) => {
      return total + Number(gig.amount || 0);
    }, 0);
  }
  
  // Dashboard-specific methods
  async getGigCount(userId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`COUNT(*)` })
      .from(gigs)
      .where(eq(gigs.userId, userId));

    return result[0]?.count || 0;
  }

  async getPendingGigCount(userId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`COUNT(*)` })
      .from(gigs)
      .where(and(
        eq(gigs.userId, userId),
        eq(gigs.status, 'confirmed'),
        sql`${gigs.date} >= CURRENT_DATE`
      ));

    return result[0]?.count || 0;
  }

  async getTotalExpensesByUserId(userId: number): Promise<number> {
    const result = await db.select({ 
      total: sql<number>`COALESCE(SUM(${expenses.amount}), 0)` 
    })
    .from(expenses)
    .where(eq(expenses.userId, userId));

    return result[0]?.total || 0;
  }

  async getTotalIncome(userId: number): Promise<number> {
    const result = await db.select({ 
      total: sql<number>`COALESCE(SUM(${gigs.amount}), 0)` 
    })
    .from(gigs)
    .where(and(
      eq(gigs.userId, userId),
      sql`${gigs.amount} IS NOT NULL`
    ));

    return result[0]?.total || 0;
  }

  async getTotalExpenses(userId: number): Promise<number> {
    return this.getTotalExpensesByUserId(userId);
  }

  async getPendingPayments(userId: number): Promise<number> {
    const result = await db.select({ 
      total: sql<number>`COALESCE(SUM(${gigs.amount}), 0)` 
    })
    .from(gigs)
    .where(and(
      eq(gigs.userId, userId),
      eq(gigs.status, 'confirmed'),
      sql`${gigs.amount} IS NOT NULL`,
      sql`${gigs.date} >= CURRENT_DATE`
    ));

    return result[0]?.total || 0;
  }
}

// Create and export a storage instance
export const storage = new DatabaseStorage();