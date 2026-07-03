import { 
  users, gigs, expenses, gigServices, services, locations, invoices, activities, gigMessages, gigMembers, gigGear, gigPlaylist, waitlist, paymentMethods, managerArtists, mileageLogs, clients, quotes, bandMembers, gigMemberPayments,
  contentSubmissions, notifications, documents,
  type User, type Gig, type Expense, type GigService, type Service, type Location, type Invoice, type Activity, type GigMessage,
  type InsertUser, type InsertGig, type InsertExpense, type InsertActivity, type InsertInvoice, type InsertService, 
  type InsertGigService, type InsertLocation, type GigMember, type InsertGigMember, type GigGear, type InsertGigGear,
  type GigPlaylist, type InsertGigPlaylist, type InsertGigMessage, type Waitlist, type InsertWaitlist,
  type PaymentMethod, type InsertPaymentMethod, type ManagerArtist, type MileageLog, type InsertMileageLog,
  type Client, type InsertClient, type Quote, type InsertQuote,
  type BandMember, type InsertBandMember, type GigMemberPayment, type InsertGigMemberPayment,
  type ContentSubmission, type InsertContentSubmission,
  type Notification, type InsertNotification,
  type Document, type InsertDocument
} from "@shared/schema";
import session from "express-session";
import { db, withDatabaseRetry } from "./db";
import { eq, and, desc, asc, sql } from "drizzle-orm";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import createMemoryStore from "memorystore";

// NOTE: `isAdmin` is intentionally never computed or set here. Admin status
// must never be derived from user-supplied data (registration email, OAuth
// email, profile updates) — that is exactly the self-service privilege
// escalation this was hardened against. It must only be granted through a
// controlled, out-of-band action (a direct DB update performed by whoever
// controls infra), never by application code reacting to request input.

const MemoryStore = createMemoryStore(session);
const PostgresSessionStore = connectPg(session);

// Storage interface
export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByUsernameSlug(slug: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsernameOrEmail(identifier: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<InsertUser>): Promise<User>;
  linkGoogleAccount(userId: number, googleId: string): Promise<User>;
  updateStripeCustomerId(id: number, customerId: string): Promise<User>;
  updateUserStripeInfo(id: number, data: {
    stripeCustomerId?: string,
    stripeSubscriptionId?: string,
    subscriptionStatus?: string,
    subscriptionEndDate?: Date
  }): Promise<User>;
  deleteUser(id: number): Promise<void>;
  softDeleteUser(id: number): Promise<User>;
  restoreUser(id: number): Promise<User>;
  getUserByPasswordResetToken(token: string): Promise<User | undefined>;
  setPasswordResetToken(id: number, token: string | null, expires: Date | null): Promise<User>;

  // Gig methods
  getGigById(id: number): Promise<Gig | undefined>;
  getGigsByUserId(userId: number): Promise<Gig[]>;
  getAllOverdueGigs(): Promise<Gig[]>;
  createGig(gig: InsertGig & { userId: number }): Promise<Gig>;
  updateGig(id: number, data: Partial<InsertGig>): Promise<Gig>;
  updateGigReminderInfo(id: number, lastReminderSentAt: Date, reminderCount: number): Promise<Gig>;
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
  getInvoiceByPaymentToken(token: string): Promise<Invoice | undefined>;
  getInvoicesByUserId(userId: number): Promise<Invoice[]>;
  getInvoicesByGigId(gigId: number): Promise<Invoice[]>;
  createInvoice(invoice: InsertInvoice & { userId: number }): Promise<Invoice>;
  updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice>;
  deleteInvoice(id: number): Promise<void>;
  generateInvoiceNumber(userId: number): Promise<string>;
  generatePaymentToken(invoiceId: number): Promise<string>;

  // Financial methods
  getTotalIncome(userId: number): Promise<number>;

  // Service methods
  getServiceById(id: number): Promise<Service | undefined>;
  getServicesByUserId(userId: number): Promise<Service[]>;
  createService(service: InsertService & { userId: number }): Promise<Service>;
  updateService(id: number, data: Partial<InsertService>): Promise<Service>;
  deleteService(id: number): Promise<void>;

  // Gig Service methods
  getGigServiceById(id: number): Promise<GigService | undefined>;
  getGigServicesByGigId(gigId: number): Promise<(GigService & { service: Service })[]>;
  addServiceToGig(gigService: InsertGigService & { gigId: number }): Promise<GigService>;
  updateGigService(id: number, data: Partial<InsertGigService>): Promise<GigService>;
  removeServiceFromGig(id: number): Promise<void>;

  // Location methods
  getLocationsByUserId(userId: number): Promise<Location[]>;
  getLocationById(id: number): Promise<Location | undefined>;
  createLocation(location: InsertLocation & { userId: number }): Promise<Location>;
  updateLocation(id: number, data: Partial<InsertLocation>): Promise<Location>;
  deleteLocation(id: number): Promise<void>;

  // Gig Member methods
  getGigMembers(gigId: number): Promise<GigMember[]>;
  addGigMember(gigId: number, member: InsertGigMember): Promise<GigMember>;
  updateGigMember(id: number, gigId: number, data: Partial<InsertGigMember>): Promise<GigMember | undefined>;
  deleteGigMember(id: number, gigId: number): Promise<boolean>;

  // Gig Gear methods
  getGigGear(gigId: number): Promise<GigGear[]>;
  addGigGear(gigId: number, gear: InsertGigGear): Promise<GigGear>;
  updateGigGear(id: number, gigId: number, data: Partial<InsertGigGear>): Promise<GigGear | undefined>;
  deleteGigGear(id: number, gigId: number): Promise<boolean>;

  // Gig Playlist methods
  getGigPlaylist(gigId: number): Promise<GigPlaylist[]>;
  addGigPlaylistItem(gigId: number, item: InsertGigPlaylist): Promise<GigPlaylist>;
  updateGigPlaylistItem(id: number, data: Partial<InsertGigPlaylist>): Promise<GigPlaylist>;
  deleteGigPlaylistItem(id: number): Promise<void>;

  // Gig Message methods
  getGigMessages(gigId: number): Promise<GigMessage[]>;
  addGigMessage(gigId: number, message: InsertGigMessage): Promise<GigMessage>;
  deleteGigMessage(id: number): Promise<void>;

  // Payment Method methods
  getPaymentMethodsByUserId(userId: number): Promise<PaymentMethod[]>;
  getPaymentMethodById(id: number): Promise<PaymentMethod | undefined>;
  getDefaultPaymentMethod(userId: number): Promise<PaymentMethod | undefined>;
  createPaymentMethod(paymentMethod: InsertPaymentMethod & { userId: number }): Promise<PaymentMethod>;
  updatePaymentMethod(id: number, data: Partial<InsertPaymentMethod>): Promise<PaymentMethod>;
  deletePaymentMethod(id: number): Promise<void>;
  setDefaultPaymentMethod(userId: number, paymentMethodId: number): Promise<void>;

  // Waitlist methods
  createWaitlistEntry(waitlistData: InsertWaitlist): Promise<Waitlist>;
  getWaitlistEntries(): Promise<Waitlist[]>;
  getWaitlistByEmail(email: string): Promise<Waitlist | null>;
  getWaitlistByReferralCode(code: string): Promise<Waitlist | null>;
  incrementReferralCount(id: number): Promise<Waitlist>;
  deleteWaitlistEntry(id: number): Promise<void>;

  // Mileage Log methods
  getMileageLogsByUserId(userId: number): Promise<MileageLog[]>;
  getMileageLogById(id: number): Promise<MileageLog | undefined>;
  getMileageLogsByGigId(gigId: number): Promise<MileageLog[]>;
  createMileageLog(log: InsertMileageLog & { userId: number; allowanceAmount: number; expenseId?: number }): Promise<MileageLog>;
  updateMileageLog(id: number, data: Partial<InsertMileageLog>): Promise<MileageLog>;
  deleteMileageLog(id: number): Promise<void>;
  getTotalMilesByUserId(userId: number, taxYear?: string): Promise<number>;

  // Client methods
  getClientsByUserId(userId: number): Promise<Client[]>;
  getClientById(id: number): Promise<Client | undefined>;
  createClient(client: InsertClient & { userId: number }): Promise<Client>;
  updateClient(id: number, data: Partial<InsertClient>): Promise<Client>;
  deleteClient(id: number): Promise<void>;

  // Quote methods
  getQuotesByUserId(userId: number): Promise<Quote[]>;
  getQuoteById(id: number): Promise<Quote | undefined>;
  getQuoteByToken(token: string): Promise<Quote | undefined>;
  createQuote(quote: InsertQuote & { userId: number; quoteNumber: string }): Promise<Quote>;
  updateQuote(id: number, data: Partial<Quote>): Promise<Quote>;
  deleteQuote(id: number): Promise<void>;
  acceptQuoteAtomically(quoteId: number, now: Date, invoiceData: InsertInvoice & { userId: number; invoiceNumber: string }): Promise<{ quote: Quote; invoiceId: number }>;
  declineQuoteAtomically(quoteId: number, now: Date): Promise<Quote | null>;
  markExpiredQuotes(userId: number): Promise<void>;

  // Band Member Roster methods
  getBandMembersByUserId(userId: number): Promise<BandMember[]>;
  getBandMemberById(id: number): Promise<BandMember | undefined>;
  createBandMember(data: Omit<InsertBandMember, 'id' | 'createdAt' | 'updatedAt'> & { userId: number }): Promise<BandMember>;
  updateBandMember(id: number, data: Partial<Omit<BandMember, 'id' | 'userId' | 'createdAt'>>): Promise<BandMember>;
  deleteBandMember(id: number): Promise<void>;

  // Gig Member Payments methods
  getGigMemberPayments(gigId: number): Promise<GigMemberPayment[]>;
  getGigMemberPaymentById(id: number): Promise<GigMemberPayment | undefined>;
  createGigMemberPayment(gigId: number, data: Omit<InsertGigMemberPayment, 'id' | 'gigId' | 'createdAt'>): Promise<GigMemberPayment>;
  updateGigMemberPayment(id: number, data: Partial<Omit<GigMemberPayment, 'id' | 'gigId' | 'createdAt'>>): Promise<GigMemberPayment>;
  deleteGigMemberPayment(id: number): Promise<void>;

  // Content Submission methods
  ensureSubmissionToken(userId: number): Promise<string>;
  regenerateSubmissionToken(userId: number): Promise<string>;
  getUserBySubmissionToken(token: string): Promise<User | undefined>;
  createContentSubmission(data: InsertContentSubmission): Promise<ContentSubmission>;
  getContentSubmissionById(id: number): Promise<ContentSubmission | undefined>;
  getContentSubmissionsByManagerId(managerId: number): Promise<ContentSubmission[]>;
  getContentSubmissionsForRoster(managerId: number): Promise<ContentSubmission[]>;
  updateContentSubmission(id: number, data: Partial<Pick<ContentSubmission, 'status' | 'managerNotes' | 'isDistributed'>>): Promise<ContentSubmission>;
  deleteContentSubmission(id: number): Promise<void>;

  // Document methods
  getDocumentById(id: number): Promise<Document | undefined>;
  getDocumentsByUserId(userId: number): Promise<Document[]>;
  createDocument(data: InsertDocument & { userId: number }): Promise<Document>;
  updateDocument(id: number, data: Partial<InsertDocument>): Promise<Document>;
  deleteDocument(id: number): Promise<void>;

  // Notification methods
  createNotification(data: InsertNotification): Promise<Notification>;
  getNotificationsByUserId(userId: number): Promise<Notification[]>;
  getUnreadNotificationCount(userId: number): Promise<number>;
  markNotificationRead(id: number, userId: number): Promise<Notification | undefined>;
  markAllNotificationsRead(userId: number): Promise<void>;

  // Manager-Artist methods
  getManagedArtists(managerId: number): Promise<ManagerArtist[]>;
  getManagedArtistById(id: number): Promise<ManagerArtist | undefined>;
  getManagedArtistByToken(token: string): Promise<ManagerArtist | undefined>;
  getManagersForArtist(artistId: number): Promise<ManagerArtist[]>;
  getPendingInvitationsForEmail(email: string): Promise<ManagerArtist[]>;
  inviteArtist(managerId: number, data: { invitedEmail: string; permissions?: string; commissionRate?: string }): Promise<ManagerArtist>;
  addManualArtist(managerId: number, data: { artistName: string; email?: string; genre?: string; notes?: string; permissions?: string; commissionRate?: string }): Promise<ManagerArtist>;
  acceptInvitation(id: number, artistId: number): Promise<ManagerArtist>;
  declineInvitation(id: number): Promise<ManagerArtist>;
  updateManagedArtist(id: number, data: Partial<{ permissions: string; commissionRate: string; isActive: boolean }>): Promise<ManagerArtist>;
  removeManagedArtist(id: number): Promise<void>;
}

// Memory Storage Implementation
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private gigs: Map<number, Gig>;
  private expenses: Map<number, Expense>;
  private activities: Map<number, Activity>;
  private invoices: Map<number, Invoice>;
  private services: Map<number, Service>;
  private gigServices: Map<number, GigService>;
  private locations: Map<number, Location>;
  private paymentMethods: Map<number, PaymentMethod>;
  private userIdCounter: number;
  private gigIdCounter: number;
  private expenseIdCounter: number;
  private activityIdCounter: number;
  private invoiceIdCounter: number;
  private serviceIdCounter: number;
  private gigServiceIdCounter: number;
  private locationIdCounter: number;
  private paymentMethodIdCounter: number;
  private clientsMap: Map<number, Client>;
  private clientIdCounter: number;
  sessionStore: session.Store;

  constructor() {
    this.users = new Map();
    this.gigs = new Map();
    this.expenses = new Map();
    this.activities = new Map();
    this.invoices = new Map();
    this.services = new Map();
    this.gigServices = new Map();
    this.locations = new Map();
    this.paymentMethods = new Map();
    this.clientsMap = new Map();
    this.userIdCounter = 1;
    this.gigIdCounter = 1;
    this.expenseIdCounter = 1;
    this.activityIdCounter = 1;
    this.invoiceIdCounter = 1;
    this.serviceIdCounter = 1;
    this.gigServiceIdCounter = 1;
    this.locationIdCounter = 1;
    this.paymentMethodIdCounter = 1;
    this.clientIdCounter = 1;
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

  async getUserByUsernameSlug(slug: string): Promise<User | undefined> {
    const spaced = slug.replace(/-/g, " ");
    return Array.from(this.users.values()).find(
      user => user.username === slug || user.username.toLowerCase() === spaced.toLowerCase()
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

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      user => (user as any).googleId === googleId
    );
  }

  async linkGoogleAccount(userId: number, googleId: string): Promise<User> {
    const user = this.users.get(userId);
    if (!user) throw new Error("User not found");
    (user as any).googleId = googleId;
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const createdAt = new Date();

    const user: User = {
      id,
      ...userData,
      profileImage: null,
      phone: null,
      bio: null,
      genre: null,
      website: null,
      accountType: 'individual',
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      googleCalendarConnected: false,
      googleCalendarTokens: null,
      googleCalendarSyncEnabled: false,
      subscriptionStatus: 'free_trial',
      subscriptionEndDate: null,
      taxId: null,
      paymentEmail: null,
      address: null,
      city: null,
      state: null,
      zip: null,
      country: null,
      notificationPreferences: null,
      isAdmin: false,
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

  async deleteUser(id: number): Promise<void> {
    this.users.delete(id);
  }

  async softDeleteUser(id: number): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error('User not found');
    const updatedUser = { ...user, deletedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async restoreUser(id: number): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error('User not found');
    const updatedUser = { ...user, deletedAt: null };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      user => (user as any).passwordResetToken === token
    );
  }

  async setPasswordResetToken(id: number, token: string | null, expires: Date | null): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error('User not found');
    const updatedUser = { ...user, passwordResetToken: token, passwordResetExpires: expires } as User;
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
    subscriptionStatus?: User['subscriptionStatus'],
    subscriptionEndDate?: Date | null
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

  async updateGigReminderInfo(id: number, lastReminderSentAt: Date, reminderCount: number): Promise<Gig> {
    const gig = await this.getGigById(id);
    if (!gig) throw new Error('Gig not found');
    const updatedGig = { ...gig, lastReminderSentAt, reminderCount };
    this.gigs.set(id, updatedGig);
    return updatedGig;
  }

  async getAllOverdueGigs(): Promise<Gig[]> {
    const allGigs: Gig[] = [];
    for (const gig of this.gigs.values()) {
      allGigs.push(gig);
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return allGigs.filter(g =>
      g.paymentStatus !== 'fully_paid' &&
      g.amount !== null &&
      Number(g.amount) > 0 &&
      new Date(g.date) < today
    );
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
      taxDeductible: expenseData.taxDeductible ?? true,
      confidenceScore: expenseData.confidenceScore ?? null,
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

  async getInvoiceByPaymentToken(token: string): Promise<Invoice | undefined> {
    return Array.from(this.invoices.values()).find(
      invoice => invoice.paymentToken === token
    );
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
      clientId: invoiceData.clientId ?? null,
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

  async generatePaymentToken(invoiceId: number): Promise<string> {
    const invoice = this.invoices.get(invoiceId);
    if (!invoice) throw new Error("Invoice not found");
    
    const token = crypto.randomUUID();
    (invoice as any).paymentToken = token;
    this.invoices.set(invoiceId, invoice);
    return token;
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

  // Service Methods
  async getServiceById(id: number): Promise<Service | undefined> {
    return this.services.get(id);
  }

  async getServicesByUserId(userId: number): Promise<Service[]> {
    return Array.from(this.services.values())
      .filter(service => service.userId === userId && service.isActive)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async createService(serviceData: InsertService & { userId: number }): Promise<Service> {
    const id = this.serviceIdCounter++;
    const createdAt = new Date();
    const updatedAt = new Date();

    const service: Service = {
      id,
      userId: serviceData.userId,
      name: serviceData.name,
      description: serviceData.description || null,
      defaultRate: serviceData.defaultRate?.toString() || null,
      rateType: serviceData.rateType || 'per_hour',
      category: serviceData.category || 'performance',
      isActive: true,
      createdAt,
      updatedAt,
    };

    this.services.set(id, service);
    return service;
  }

  async updateService(id: number, data: Partial<InsertService>): Promise<Service> {
    const existingService = this.services.get(id);
    if (!existingService) {
      throw new Error("Service not found");
    }

    const updatedAt = new Date();
    const updatedService: Service = {
      ...existingService,
      ...data,
      defaultRate: data.defaultRate?.toString() || existingService.defaultRate,
      updatedAt,
    };

    this.services.set(id, updatedService);
    return updatedService;
  }

  async deleteService(id: number): Promise<void> {
    this.services.delete(id);
  }

  // Gig Service Methods
  async getGigServiceById(id: number): Promise<GigService | undefined> {
    return this.gigServices.get(id);
  }

  async getGigServicesByGigId(gigId: number): Promise<(GigService & { service: Service })[]> {
    const gigServices = Array.from(this.gigServices.values())
      .filter(gs => gs.gigId === gigId);

    return gigServices.map(gs => {
      const service = this.services.get(gs.serviceId);
      if (!service) {
        throw new Error(`Service with id ${gs.serviceId} not found`);
      }
      return { ...gs, service };
    });
  }

  async addServiceToGig(gigServiceData: InsertGigService & { gigId: number }): Promise<GigService> {
    const id = this.gigServiceIdCounter++;
    const createdAt = new Date();

    const gigService: GigService = {
      id,
      gigId: gigServiceData.gigId,
      serviceId: gigServiceData.serviceId,
      customRate: gigServiceData.customRate?.toString() || null,
      quantity: gigServiceData.quantity?.toString() || '1',
      notes: gigServiceData.notes || null,
      includeInInvoice: gigServiceData.includeInInvoice ?? true,
      createdAt,
    };

    this.gigServices.set(id, gigService);
    return gigService;
  }

  async updateGigService(id: number, data: Partial<InsertGigService>): Promise<GigService> {
    const existingGigService = this.gigServices.get(id);
    if (!existingGigService) {
      throw new Error("Gig service not found");
    }

    const updatedGigService: GigService = {
      ...existingGigService,
      ...data,
      customRate: data.customRate?.toString() || existingGigService.customRate,
      quantity: data.quantity?.toString() || existingGigService.quantity,
    };

    this.gigServices.set(id, updatedGigService);
    return updatedGigService;
  }

  async removeServiceFromGig(id: number): Promise<void> {
    this.gigServices.delete(id);
  }

  // Location Methods
  async getLocationsByUserId(userId: number): Promise<Location[]> {
    return Array.from(this.locations.values())
      .filter(location => location.userId === userId)
      .sort((a, b) => a.venueName.localeCompare(b.venueName));
  }

  async getLocationById(id: number): Promise<Location | undefined> {
    return this.locations.get(id);
  }

  async createLocation(locationData: InsertLocation & { userId: number }): Promise<Location> {
    const id = this.locationIdCounter++;
    const createdAt = new Date();
    const updatedAt = new Date();

    const location: Location = {
      id,
      userId: locationData.userId,
      venueName: locationData.venueName,
      venueAddress: locationData.venueAddress || null,
      city: locationData.city || null,
      country: locationData.country || null,
      what3words: locationData.what3words || null,
      parking: locationData.parking || null,
      loadIn: locationData.loadIn || null,
      notes: locationData.notes || null,
      venueContact: locationData.venueContact || null,
      venuePhone: locationData.venuePhone || null,
      venueEmail: locationData.venueEmail || null,
      latitude: locationData.latitude?.toString() || null,
      longitude: locationData.longitude?.toString() || null,
      createdAt,
      updatedAt,
    };

    this.locations.set(id, location);
    return location;
  }

  async updateLocation(id: number, data: Partial<InsertLocation>): Promise<Location> {
    const existingLocation = this.locations.get(id);
    if (!existingLocation) {
      throw new Error("Location not found");
    }

    const updatedAt = new Date();
    const updatedLocation: Location = {
      ...existingLocation,
      ...data,
      latitude: data.latitude?.toString() || existingLocation.latitude,
      longitude: data.longitude?.toString() || existingLocation.longitude,
      updatedAt,
    };

    this.locations.set(id, updatedLocation);
    return updatedLocation;
  }

  async deleteLocation(id: number): Promise<void> {
    this.locations.delete(id);
  }

  // Payment Method methods
  async getPaymentMethodsByUserId(userId: number): Promise<PaymentMethod[]> {
    return Array.from(this.paymentMethods.values()).filter(
      pm => pm.userId === userId
    );
  }

  async getPaymentMethodById(id: number): Promise<PaymentMethod | undefined> {
    return this.paymentMethods.get(id);
  }

  async getDefaultPaymentMethod(userId: number): Promise<PaymentMethod | undefined> {
    return Array.from(this.paymentMethods.values()).find(
      pm => pm.userId === userId && pm.isDefault
    );
  }

  async createPaymentMethod(data: InsertPaymentMethod & { userId: number }): Promise<PaymentMethod> {
    const id = this.paymentMethodIdCounter++;
    const now = new Date();
    
    const paymentMethod: PaymentMethod = {
      id,
      userId: data.userId,
      type: data.type,
      label: data.label,
      isDefault: data.isDefault || false,
      accountName: data.accountName || null,
      sortCode: data.sortCode || null,
      accountNumber: data.accountNumber || null,
      iban: data.iban || null,
      bic: data.bic || null,
      paypalEmail: data.paypalEmail || null,
      createdAt: now,
      updatedAt: now,
    };

    this.paymentMethods.set(id, paymentMethod);
    return paymentMethod;
  }

  async updatePaymentMethod(id: number, data: Partial<InsertPaymentMethod>): Promise<PaymentMethod> {
    const existing = this.paymentMethods.get(id);
    if (!existing) {
      throw new Error("Payment method not found");
    }

    const updated: PaymentMethod = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };

    this.paymentMethods.set(id, updated);
    return updated;
  }

  async deletePaymentMethod(id: number): Promise<void> {
    this.paymentMethods.delete(id);
  }

  async setDefaultPaymentMethod(userId: number, paymentMethodId: number): Promise<void> {
    for (const [id, pm] of this.paymentMethods) {
      if (pm.userId === userId) {
        pm.isDefault = id === paymentMethodId;
      }
    }
  }

  async createWaitlistEntry(waitlistData: InsertWaitlist): Promise<Waitlist> {
    throw new Error("MemStorage: use DatabaseStorage for waitlist");
  }
  async getWaitlistEntries(): Promise<Waitlist[]> { return []; }
  async getWaitlistByEmail(email: string): Promise<Waitlist | null> { return null; }
  async getWaitlistByReferralCode(code: string): Promise<Waitlist | null> { return null; }
  async incrementReferralCount(id: number): Promise<Waitlist> {
    throw new Error("MemStorage: use DatabaseStorage for waitlist");
  }
  async deleteWaitlistEntry(id: number): Promise<void> {}

  async getMileageLogsByUserId(userId: number): Promise<MileageLog[]> {
    return [] as MileageLog[];
  }

  async getMileageLogById(id: number): Promise<MileageLog | undefined> {
    return undefined;
  }

  async getMileageLogsByGigId(gigId: number): Promise<MileageLog[]> {
    return [] as MileageLog[];
  }

  async createMileageLog(log: InsertMileageLog & { userId: number; allowanceAmount: number; expenseId?: number }): Promise<MileageLog> {
    throw new Error("MemStorage: createMileageLog not implemented");
  }

  async updateMileageLog(id: number, data: Partial<InsertMileageLog>): Promise<MileageLog> {
    throw new Error("MemStorage: updateMileageLog not implemented");
  }

  async deleteMileageLog(id: number): Promise<void> {
    return;
  }

  async getTotalMilesByUserId(userId: number, taxYear?: string): Promise<number> {
    return 0;
  }

  async getClientsByUserId(userId: number): Promise<Client[]> {
    return Array.from(this.clientsMap.values()).filter(c => c.userId === userId);
  }

  async getClientById(id: number): Promise<Client | undefined> {
    return this.clientsMap.get(id);
  }

  async createClient(client: InsertClient & { userId: number }): Promise<Client> {
    const id = this.clientIdCounter++;
    const now = new Date();
    const newClient: Client = { id, ...client, createdAt: now, updatedAt: now };
    this.clientsMap.set(id, newClient);
    return newClient;
  }

  async updateClient(id: number, data: Partial<InsertClient>): Promise<Client> {
    const existing = this.clientsMap.get(id);
    if (!existing) throw new Error("Client not found");
    const updated = { ...existing, ...data, updatedAt: new Date() };
    this.clientsMap.set(id, updated);
    return updated;
  }

  async deleteClient(id: number): Promise<void> {
    this.clientsMap.delete(id);
  }

  // Quote stubs — MemStorage delegates quote operations to DatabaseStorage at runtime
  async getQuotesByUserId(_userId: number): Promise<Quote[]> { return []; }
  async getQuoteById(_id: number): Promise<Quote | undefined> { return undefined; }
  async getQuoteByToken(_token: string): Promise<Quote | undefined> { return undefined; }
  async createQuote(_data: InsertQuote & { userId: number; quoteNumber: string }): Promise<Quote> {
    throw new Error("MemStorage: use DatabaseStorage for quotes");
  }
  async updateQuote(_id: number, _data: Partial<Quote>): Promise<Quote> {
    throw new Error("MemStorage: use DatabaseStorage for quotes");
  }
  async deleteQuote(_id: number): Promise<void> {}
  async acceptQuoteAtomically(_quoteId: number, _now: Date, _invoiceData: InsertInvoice & { userId: number; invoiceNumber: string }): Promise<{ quote: Quote; invoiceId: number }> {
    throw new Error("MemStorage: use DatabaseStorage for quotes");
  }
  async declineQuoteAtomically(_quoteId: number, _now: Date): Promise<Quote | null> {
    throw new Error("MemStorage: use DatabaseStorage for quotes");
  }
  async markExpiredQuotes(_userId: number): Promise<void> {}

  // Band member stubs
  async getBandMembersByUserId(_userId: number): Promise<BandMember[]> { return []; }
  async getBandMemberById(_id: number): Promise<BandMember | undefined> { return undefined; }
  async createBandMember(_data: Omit<InsertBandMember, 'id' | 'createdAt' | 'updatedAt'> & { userId: number }): Promise<BandMember> {
    throw new Error("MemStorage: use DatabaseStorage for band members");
  }
  async updateBandMember(_id: number, _data: Partial<Omit<BandMember, 'id' | 'userId' | 'createdAt'>>): Promise<BandMember> {
    throw new Error("MemStorage: use DatabaseStorage for band members");
  }
  async deleteBandMember(_id: number): Promise<void> {}

  // Gig member payment stubs
  async getGigMemberPayments(_gigId: number): Promise<GigMemberPayment[]> { return []; }
  async getGigMemberPaymentById(_id: number): Promise<GigMemberPayment | undefined> { return undefined; }
  async createGigMemberPayment(_gigId: number, _data: Omit<InsertGigMemberPayment, 'id' | 'gigId' | 'createdAt'>): Promise<GigMemberPayment> {
    throw new Error("MemStorage: use DatabaseStorage for gig member payments");
  }
  async updateGigMemberPayment(_id: number, _data: Partial<Omit<GigMemberPayment, 'id' | 'gigId' | 'createdAt'>>): Promise<GigMemberPayment> {
    throw new Error("MemStorage: use DatabaseStorage for gig member payments");
  }
  async deleteGigMemberPayment(_id: number): Promise<void> {}

  // Content submission stubs
  async ensureSubmissionToken(_userId: number): Promise<string> {
    throw new Error("MemStorage: use DatabaseStorage for content submissions");
  }
  async regenerateSubmissionToken(_userId: number): Promise<string> {
    throw new Error("MemStorage: use DatabaseStorage for content submissions");
  }
  async getUserBySubmissionToken(_token: string): Promise<User | undefined> { return undefined; }
  async createContentSubmission(_data: InsertContentSubmission): Promise<ContentSubmission> {
    throw new Error("MemStorage: use DatabaseStorage for content submissions");
  }
  async getContentSubmissionById(_id: number): Promise<ContentSubmission | undefined> { return undefined; }
  async getContentSubmissionsByManagerId(_managerId: number): Promise<ContentSubmission[]> { return []; }
  async getContentSubmissionsForRoster(_managerId: number): Promise<ContentSubmission[]> { return []; }
  async updateContentSubmission(_id: number, _data: Partial<Pick<ContentSubmission, 'status' | 'managerNotes' | 'isDistributed'>>): Promise<ContentSubmission> {
    throw new Error("MemStorage: use DatabaseStorage for content submissions");
  }
  async deleteContentSubmission(_id: number): Promise<void> {
    throw new Error("MemStorage: use DatabaseStorage for content submissions");
  }

  // Document stubs
  async getDocumentById(_id: number): Promise<Document | undefined> { return undefined; }
  async getDocumentsByUserId(_userId: number): Promise<Document[]> { return []; }
  async createDocument(_data: InsertDocument & { userId: number }): Promise<Document> {
    throw new Error("MemStorage: use DatabaseStorage for documents");
  }
  async updateDocument(_id: number, _data: Partial<InsertDocument>): Promise<Document> {
    throw new Error("MemStorage: use DatabaseStorage for documents");
  }
  async deleteDocument(_id: number): Promise<void> {}

  // Notification stubs
  async createNotification(_data: InsertNotification): Promise<Notification> {
    throw new Error("MemStorage: use DatabaseStorage for notifications");
  }
  async getNotificationsByUserId(_userId: number): Promise<Notification[]> { return []; }
  async getUnreadNotificationCount(_userId: number): Promise<number> { return 0; }
  async markNotificationRead(_id: number, _userId: number): Promise<Notification | undefined> { return undefined; }
  async markAllNotificationsRead(_userId: number): Promise<void> {}
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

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
    return withDatabaseRetry(async () => {
      const [user] = await db.select().from(users).where(eq(users.id, id));
      return user;
    });
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      const [user] = await db.select().from(users).where(eq(users.username, username));
      return user;
    });
  }

  async getUserByUsernameSlug(slug: string): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      const [exact] = await db.select().from(users).where(eq(users.username, slug));
      if (exact) return exact;
      const normalized = slug.toLowerCase().replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();
      const allUsers = await db.select().from(users);
      const match = allUsers.find(u => {
        const uNorm = (u.username || "").toLowerCase().replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();
        return uNorm === normalized;
      });
      return match;
    });
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      // Case-insensitive lookup — email uniqueness and admin binding both rely
      // on this being consistent regardless of how the email was cased at signup.
      const [user] = await db.select().from(users).where(sql`lower(${users.email}) = lower(${email})`);
      return user;
    });
  }

  async getUserByUsernameOrEmail(identifier: string): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      const [user] = await db.select().from(users)
        .where(sql`${users.username} = ${identifier} OR lower(${users.email}) = lower(${identifier})`);
      return user;
    });
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      const [user] = await db.select().from(users)
        .where(eq(users.googleId, googleId));
      return user;
    });
  }

  async linkGoogleAccount(userId: number, googleId: string): Promise<User> {
    return withDatabaseRetry(async () => {
      const [user] = await db.update(users)
        .set({ googleId })
        .where(eq(users.id, userId))
        .returning();
      return user;
    });
  }

  async createUser(userData: InsertUser): Promise<User> {
    return withDatabaseRetry(async () => {
      const [user] = await db.insert(users).values({
        ...userData,
        subscriptionStatus: 'free_trial',
        isAdmin: false,
      }).returning();
      return user;
    });
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User> {
    return withDatabaseRetry(async () => {
      const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
      return user;
    });
  }

  async updateStripeCustomerId(id: number, customerId: string): Promise<User> {
    return withDatabaseRetry(async () => {
      const [user] = await db.update(users)
        .set({ stripeCustomerId: customerId })
        .where(eq(users.id, id))
        .returning();
      return user;
    });
  }

  async updateUserStripeInfo(id: number, data: {
    stripeCustomerId?: string,
    stripeSubscriptionId?: string,
    subscriptionStatus?: 'free_trial' | 'active' | 'past_due' | 'cancelled',
    subscriptionEndDate?: Date
  }): Promise<User> {
    return withDatabaseRetry(async () => {
      const [user] = await db.update(users)
        .set(data)
        .where(eq(users.id, id))
        .returning();
      return user;
    });
  }

  async deleteUser(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(users).where(eq(users.id, id));
    });
  }

  async softDeleteUser(id: number): Promise<User> {
    return withDatabaseRetry(async () => {
      const [user] = await db.update(users)
        .set({ deletedAt: new Date() })
        .where(eq(users.id, id))
        .returning();
      return user;
    });
  }

  async restoreUser(id: number): Promise<User> {
    return withDatabaseRetry(async () => {
      const [user] = await db.update(users)
        .set({ deletedAt: null })
        .where(eq(users.id, id))
        .returning();
      return user;
    });
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      const [user] = await db.select().from(users)
        .where(eq(users.passwordResetToken, token));
      return user;
    });
  }

  async setPasswordResetToken(id: number, token: string | null, expires: Date | null): Promise<User> {
    return withDatabaseRetry(async () => {
      const [user] = await db.update(users)
        .set({ passwordResetToken: token, passwordResetExpires: expires })
        .where(eq(users.id, id))
        .returning();
      return user;
    });
  }

  // Gig Methods
  async getGigById(id: number): Promise<Gig | undefined> {
    return withDatabaseRetry(async () => {
      const [gig] = await db.select().from(gigs).where(eq(gigs.id, id));
      return gig;
    });
  }

  async getGigsByUserId(userId: number): Promise<Gig[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(gigs).where(eq(gigs.userId, userId));
    });
  }

  async createGig(gigData: InsertGig & { userId: number }): Promise<Gig> {
    return withDatabaseRetry(async () => {
      const [gig] = await db.insert(gigs).values(gigData).returning();
      return gig;
    });
  }

  async updateGig(id: number, data: Partial<InsertGig>): Promise<Gig> {
    return withDatabaseRetry(async () => {
      const [gig] = await db.update(gigs).set(data).where(eq(gigs.id, id)).returning();
      return gig;
    });
  }

  async updateGigReminderInfo(id: number, lastReminderSentAt: Date, reminderCount: number): Promise<Gig> {
    return withDatabaseRetry(async () => {
      const [gig] = await db.update(gigs)
        .set({ lastReminderSentAt, reminderCount })
        .where(eq(gigs.id, id))
        .returning();
      return gig;
    });
  }

  async getAllOverdueGigs(): Promise<Gig[]> {
    return withDatabaseRetry(async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const allGigs = await db.select().from(gigs);
      return allGigs.filter(g =>
        g.paymentStatus !== 'fully_paid' &&
        g.amount !== null &&
        Number(g.amount) > 0 &&
        new Date(g.date) < today
      );
    });
  }

  async deleteGig(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.transaction(async (tx) => {
        // Delete associated expenses first
        await tx.delete(expenses).where(eq(expenses.gigId, id));
        // Delete associated gig services
        await tx.delete(gigServices).where(eq(gigServices.gigId, id));
        // Delete associated gig members
        await tx.delete(gigMembers).where(eq(gigMembers.gigId, id));
        // Delete associated gig gear
        await tx.delete(gigGear).where(eq(gigGear.gigId, id));
        // Delete associated gig playlist
        await tx.delete(gigPlaylist).where(eq(gigPlaylist.gigId, id));
        // Delete associated gig messages
        await tx.delete(gigMessages).where(eq(gigMessages.gigId, id));
        // Delete associated invoices
        await tx.delete(invoices).where(eq(invoices.gigId, id));
        // Finally delete the gig
        await tx.delete(gigs).where(eq(gigs.id, id));
      });
    });
  }

  async getPendingGigCount(userId: number): Promise<number> {
    return withDatabaseRetry(async () => {
      const userGigs = await db.select()
        .from(gigs)
        .where(eq(gigs.userId, userId));

      const now = new Date();
      return userGigs.filter(gig => new Date(gig.date) > now).length;
    });
  }

  async getGigCount(userId: number): Promise<number> {
    return withDatabaseRetry(async () => {
      const userGigs = await db.select()
        .from(gigs)
        .where(eq(gigs.userId, userId));

      const now = new Date();
      return userGigs.filter(gig => new Date(gig.date) <= now).length;
    });
  }

  async getPendingPayments(userId: number): Promise<number> {
    return withDatabaseRetry(async () => {
      const pendingGigs = await db.select()
        .from(gigs)
        .where(and(
          eq(gigs.userId, userId),
          eq(gigs.paymentStatus, 'not_paid')
        ));

      return pendingGigs.reduce((total, gig) => {
        return total + Number(gig.amount || 0);
      }, 0);
    });
  }

  // Expense Methods
  async getExpenseById(id: number): Promise<Expense | undefined> {
    return withDatabaseRetry(async () => {
      const [expense] = await db.select().from(expenses).where(eq(expenses.id, id));
      return expense;
    });
  }

  async getExpensesByUserId(userId: number): Promise<Expense[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(expenses).where(eq(expenses.userId, userId));
    });
  }

  async getExpensesByGigId(gigId: number): Promise<Expense[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(expenses).where(eq(expenses.gigId, gigId));
    });
  }

  async createExpense(expenseData: InsertExpense & { userId: number }): Promise<Expense> {
    return withDatabaseRetry(async () => {
      const [expense] = await db.insert(expenses).values(expenseData).returning();
      return expense;
    });
  }

  async updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense> {
    return withDatabaseRetry(async () => {
      const [expense] = await db.update(expenses).set(data).where(eq(expenses.id, id)).returning();
      return expense;
    });
  }

  async deleteExpense(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(expenses).where(eq(expenses.id, id));
    });
  }

  async getTotalExpenses(userId: number): Promise<number> {
    const userExpenses = await this.getExpensesByUserId(userId);
    return userExpenses.reduce((total, expense) => {
      return total + Number(expense.amount || 0);
    }, 0);
  }

  // Activity Methods
  async createActivity(activityData: InsertActivity & { userId: number }): Promise<Activity> {
    return withDatabaseRetry(async () => {
      const [activity] = await db.insert(activities).values(activityData).returning();
      return activity;
    });
  }

  async getActivitiesByUserId(userId: number): Promise<Activity[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(activities)
        .where(eq(activities.userId, userId))
        .orderBy(desc(activities.createdAt));
    });
  }

  // Invoice Methods
  async getInvoiceById(id: number): Promise<Invoice | undefined> {
    return withDatabaseRetry(async () => {
      const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
      return invoice;
    });
  }

  async getInvoiceByPaymentToken(token: string): Promise<Invoice | undefined> {
    return withDatabaseRetry(async () => {
      const [invoice] = await db.select().from(invoices).where(eq(invoices.paymentToken, token));
      return invoice;
    });
  }

  async getInvoicesByUserId(userId: number): Promise<Invoice[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(invoices)
        .where(eq(invoices.userId, userId))
        .orderBy(desc(invoices.createdAt));
    });
  }

  async getInvoicesByGigId(gigId: number): Promise<Invoice[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(invoices)
        .where(eq(invoices.gigId, gigId));
    });
  }

  async createInvoice(invoiceData: InsertInvoice & { userId: number }): Promise<Invoice> {
    return withDatabaseRetry(async () => {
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
    });
  }

  async updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice> {
    return withDatabaseRetry(async () => {
      const [invoice] = await db.update(invoices)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(invoices.id, id))
        .returning();

      return invoice;
    });
  }

  async deleteInvoice(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(invoices).where(eq(invoices.id, id));
    });
  }

  async generateInvoiceNumber(userId: number): Promise<string> {
    const userInvoices = await this.getInvoicesByUserId(userId);
    const invoiceCount = userInvoices.length + 1;
    const year = new Date().getFullYear();
    return `INV-${year}-${invoiceCount.toString().padStart(4, '0')}`;
  }

  async generatePaymentToken(invoiceId: number): Promise<string> {
    return withDatabaseRetry(async () => {
      const token = crypto.randomUUID();
      const [invoice] = await db.update(invoices)
        .set({ paymentToken: token, updatedAt: new Date() })
        .where(eq(invoices.id, invoiceId))
        .returning();
      
      if (!invoice) throw new Error("Invoice not found");
      return token;
    });
  }

  // Financial Methods
  async getTotalIncome(userId: number): Promise<number> {
    return withDatabaseRetry(async () => {
      const confirmedGigs = await db.select()
        .from(gigs)
        .where(and(
          eq(gigs.userId, userId),
          eq(gigs.status, 'confirmed')
        ));

      return confirmedGigs.reduce((total, gig) => {
        return total + Number(gig.amount || 0);
      }, 0);
    });
  }

  // Dashboard-specific methods
  // Note: getGigCount, getPendingGigCount, getTotalIncome, getPendingPayments 
  // are defined earlier in the class

  async getTotalExpensesByUserId(userId: number): Promise<number> {
    const result = await db.select({
      total: sql<number>`COALESCE(SUM(${expenses.amount}), 0)`
    })
    .from(expenses)
    .where(eq(expenses.userId, userId));

    return result[0]?.total || 0;
  }

  async getTotalExpenses(userId: number): Promise<number> {
    return this.getTotalExpensesByUserId(userId);
  }

  // Service Methods
  async getServiceById(id: number): Promise<Service | undefined> {
    return withDatabaseRetry(async () => {
      const [service] = await db.select().from(services).where(eq(services.id, id));
      return service;
    });
  }

  async getServicesByUserId(userId: number): Promise<Service[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(services)
        .where(and(eq(services.userId, userId), eq(services.isActive, true)))
        .orderBy(asc(services.name));
    });
  }

  async createService(serviceData: InsertService & { userId: number }): Promise<Service> {
    return withDatabaseRetry(async () => {
      const [service] = await db.insert(services).values(serviceData).returning();
      return service;
    });
  }

  async updateService(id: number, data: Partial<InsertService>): Promise<Service> {
    return withDatabaseRetry(async () => {
      const [service] = await db.update(services)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(services.id, id))
        .returning();
      return service;
    });
  }

  async deleteService(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.update(services)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(services.id, id));
    });
  }

  // Gig Service Methods
  async getGigServiceById(id: number): Promise<GigService | undefined> {
    return withDatabaseRetry(async () => {
      const [gigService] = await db.select().from(gigServices).where(eq(gigServices.id, id));
      return gigService;
    });
  }

  async getGigServicesByGigId(gigId: number): Promise<(GigService & { service: Service })[]> {
    return withDatabaseRetry(async () => {
      const result = await db.select({
        id: gigServices.id,
        gigId: gigServices.gigId,
        serviceId: gigServices.serviceId,
        customRate: gigServices.customRate,
        quantity: gigServices.quantity,
        notes: gigServices.notes,
        includeInInvoice: gigServices.includeInInvoice,
        createdAt: gigServices.createdAt,
        service: {
          id: services.id,
          userId: services.userId,
          name: services.name,
          description: services.description,
          defaultRate: services.defaultRate,
          rateType: services.rateType,
          category: services.category,
          isActive: services.isActive,
          createdAt: services.createdAt,
          updatedAt: services.updatedAt,
        }
      })
      .from(gigServices)
      .innerJoin(services, eq(gigServices.serviceId, services.id))
      .where(eq(gigServices.gigId, gigId));

      return result.map(row => ({
        id: row.id,
        gigId: row.gigId,
        serviceId: row.serviceId,
        customRate: row.customRate,
        quantity: row.quantity,
        notes: row.notes,
        includeInInvoice: row.includeInInvoice,
        createdAt: row.createdAt,
        service: row.service
      }));
    });
  }

  async addServiceToGig(gigServiceData: InsertGigService & { gigId: number }): Promise<GigService> {
    return withDatabaseRetry(async () => {
      const [gigService] = await db.insert(gigServices).values(gigServiceData).returning();
      return gigService;
    });
  }

  async updateGigService(id: number, data: Partial<InsertGigService>): Promise<GigService> {
    return withDatabaseRetry(async () => {
      const [gigService] = await db.update(gigServices)
        .set(data)
        .where(eq(gigServices.id, id))
        .returning();
      return gigService;
    });
  }

  async removeServiceFromGig(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(gigServices).where(eq(gigServices.id, id));
    });
  }

  // Location Methods
  async getLocationsByUserId(userId: number): Promise<Location[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(locations)
        .where(eq(locations.userId, userId))
        .orderBy(asc(locations.venueName));
    });
  }

  async getLocationById(id: number): Promise<Location | undefined> {
    return withDatabaseRetry(async () => {
      const [location] = await db.select().from(locations).where(eq(locations.id, id));
      return location;
    });
  }

  async createLocation(locationData: InsertLocation & { userId: number }): Promise<Location> {
    return withDatabaseRetry(async () => {
      const [location] = await db.insert(locations).values({
        ...locationData,
        updatedAt: new Date()
      }).returning();
      return location;
    });
  }

  async updateLocation(id: number, data: Partial<InsertLocation>): Promise<Location> {
    return withDatabaseRetry(async () => {
      const [location] = await db.update(locations)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(locations.id, id))
        .returning();
      return location;
    });
  }

  async deleteLocation(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(locations).where(eq(locations.id, id));
    });
  }

  // Gig Member Methods
  async getGigMembers(gigId: number): Promise<GigMember[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(gigMembers)
        .where(eq(gigMembers.gigId, gigId))
        .orderBy(asc(gigMembers.name));
    });
  }

  async addGigMember(gigId: number, memberData: InsertGigMember): Promise<GigMember> {
    return withDatabaseRetry(async () => {
      const [member] = await db.insert(gigMembers).values({
        ...memberData,
        gigId,
        createdAt: new Date()
      }).returning();
      return member;
    });
  }

  async updateGigMember(id: number, gigId: number, data: Partial<InsertGigMember>): Promise<GigMember | undefined> {
    return withDatabaseRetry(async () => {
      const { gigId: _ignoredGigId, ...safeData } = data as any;
      const [member] = await db.update(gigMembers)
        .set(safeData)
        .where(and(eq(gigMembers.id, id), eq(gigMembers.gigId, gigId)))
        .returning();
      return member;
    });
  }

  async deleteGigMember(id: number, gigId: number): Promise<boolean> {
    return withDatabaseRetry(async () => {
      const result = await db.delete(gigMembers)
        .where(and(eq(gigMembers.id, id), eq(gigMembers.gigId, gigId)))
        .returning();
      return result.length > 0;
    });
  }

  // Gig Gear Methods
  async getGigGear(gigId: number): Promise<GigGear[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(gigGear)
        .where(eq(gigGear.gigId, gigId))
        .orderBy(asc(gigGear.category), asc(gigGear.item));
    });
  }

  async addGigGear(gigId: number, gearData: InsertGigGear): Promise<GigGear> {
    return withDatabaseRetry(async () => {
      const [gear] = await db.insert(gigGear).values({
        ...gearData,
        gigId,
        createdAt: new Date()
      }).returning();
      return gear;
    });
  }

  async updateGigGear(id: number, gigId: number, data: Partial<InsertGigGear>): Promise<GigGear | undefined> {
    return withDatabaseRetry(async () => {
      const { gigId: _ignoredGigId, ...safeData } = data as any;
      const [gear] = await db.update(gigGear)
        .set(safeData)
        .where(and(eq(gigGear.id, id), eq(gigGear.gigId, gigId)))
        .returning();
      return gear;
    });
  }

  async deleteGigGear(id: number, gigId: number): Promise<boolean> {
    return withDatabaseRetry(async () => {
      const result = await db.delete(gigGear)
        .where(and(eq(gigGear.id, id), eq(gigGear.gigId, gigId)))
        .returning();
      return result.length > 0;
    });
  }

  // Gig Playlist Methods
  async getGigPlaylist(gigId: number): Promise<GigPlaylist[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(gigPlaylist)
        .where(eq(gigPlaylist.gigId, gigId))
        .orderBy(asc(gigPlaylist.orderIndex));
    });
  }

  async addGigPlaylistItem(gigId: number, itemData: InsertGigPlaylist): Promise<GigPlaylist> {
    return withDatabaseRetry(async () => {
      const [item] = await db.insert(gigPlaylist).values({
        ...itemData,
        gigId,
        createdAt: new Date()
      }).returning();
      return item;
    });
  }

  async updateGigPlaylistItem(id: number, data: Partial<InsertGigPlaylist>): Promise<GigPlaylist> {
    return withDatabaseRetry(async () => {
      const [item] = await db.update(gigPlaylist)
        .set(data)
        .where(eq(gigPlaylist.id, id))
        .returning();
      return item;
    });
  }

  async deleteGigPlaylistItem(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(gigPlaylist).where(eq(gigPlaylist.id, id));
    });
  }

  // Gig Message Methods
  async getGigMessages(gigId: number): Promise<GigMessage[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(gigMessages)
        .where(eq(gigMessages.gigId, gigId))
        .orderBy(desc(gigMessages.createdAt));
    });
  }

  async addGigMessage(gigId: number, messageData: InsertGigMessage): Promise<GigMessage> {
    return withDatabaseRetry(async () => {
      const [message] = await db.insert(gigMessages).values({
        ...messageData,
        gigId,
        createdAt: new Date()
      }).returning();
      return message;
    });
  }

  async deleteGigMessage(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(gigMessages).where(eq(gigMessages.id, id));
    });
  }

  // Waitlist Methods
  async createWaitlistEntry(waitlistData: InsertWaitlist): Promise<Waitlist> {
    return withDatabaseRetry(async () => {
      const [entry] = await db.insert(waitlist).values(waitlistData).returning();
      return entry;
    });
  }

  async getWaitlistEntries(): Promise<Waitlist[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(waitlist).orderBy(desc(waitlist.createdAt));
    });
  }

  async getWaitlistByEmail(email: string): Promise<Waitlist | null> {
    return withDatabaseRetry(async () => {
      const [entry] = await db.select().from(waitlist).where(eq(waitlist.email, email));
      return entry || null;
    });
  }

  async getWaitlistByReferralCode(code: string): Promise<Waitlist | null> {
    return withDatabaseRetry(async () => {
      const [entry] = await db.select().from(waitlist).where(eq(waitlist.referralCode, code));
      return entry || null;
    });
  }

  async incrementReferralCount(id: number): Promise<Waitlist> {
    return withDatabaseRetry(async () => {
      const [updated] = await db
        .update(waitlist)
        .set({ referralCount: sql`${waitlist.referralCount} + 1` })
        .where(eq(waitlist.id, id))
        .returning();
      return updated;
    });
  }

  async deleteWaitlistEntry(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(waitlist).where(eq(waitlist.id, id));
    });
  }

  // Payment Method Methods
  async getPaymentMethodsByUserId(userId: number): Promise<PaymentMethod[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(paymentMethods)
        .where(eq(paymentMethods.userId, userId))
        .orderBy(desc(paymentMethods.isDefault), asc(paymentMethods.createdAt));
    });
  }

  async getPaymentMethodById(id: number): Promise<PaymentMethod | undefined> {
    return withDatabaseRetry(async () => {
      const [paymentMethod] = await db.select()
        .from(paymentMethods)
        .where(eq(paymentMethods.id, id));
      return paymentMethod;
    });
  }

  async getDefaultPaymentMethod(userId: number): Promise<PaymentMethod | undefined> {
    return withDatabaseRetry(async () => {
      const [paymentMethod] = await db.select()
        .from(paymentMethods)
        .where(and(eq(paymentMethods.userId, userId), eq(paymentMethods.isDefault, true)));
      return paymentMethod;
    });
  }

  async createPaymentMethod(data: InsertPaymentMethod & { userId: number }): Promise<PaymentMethod> {
    return withDatabaseRetry(async () => {
      const now = new Date();
      const [paymentMethod] = await db.insert(paymentMethods).values({
        ...data,
        createdAt: now,
        updatedAt: now,
      }).returning();
      return paymentMethod;
    });
  }

  async updatePaymentMethod(id: number, data: Partial<InsertPaymentMethod>): Promise<PaymentMethod> {
    return withDatabaseRetry(async () => {
      const [paymentMethod] = await db.update(paymentMethods)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(paymentMethods.id, id))
        .returning();
      return paymentMethod;
    });
  }

  async deletePaymentMethod(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
    });
  }

  async setDefaultPaymentMethod(userId: number, paymentMethodId: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.update(paymentMethods)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(paymentMethods.userId, userId));
      await db.update(paymentMethods)
        .set({ isDefault: true, updatedAt: new Date() })
        .where(eq(paymentMethods.id, paymentMethodId));
    });
  }

  // Manager-Artist Methods
  async getManagedArtists(managerId: number): Promise<ManagerArtist[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(managerArtists)
        .where(eq(managerArtists.managerId, managerId))
        .orderBy(desc(managerArtists.createdAt));
    });
  }

  async getManagedArtistById(id: number): Promise<ManagerArtist | undefined> {
    return withDatabaseRetry(async () => {
      const [result] = await db.select()
        .from(managerArtists)
        .where(eq(managerArtists.id, id));
      return result;
    });
  }

  async getManagedArtistByToken(token: string): Promise<ManagerArtist | undefined> {
    return withDatabaseRetry(async () => {
      const [result] = await db.select()
        .from(managerArtists)
        .where(eq(managerArtists.invitationToken, token));
      return result;
    });
  }

  async getManagersForArtist(artistId: number): Promise<ManagerArtist[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(managerArtists)
        .where(and(
          eq(managerArtists.artistId, artistId),
          eq(managerArtists.invitationStatus, 'accepted'),
          eq(managerArtists.isActive, true)
        ));
    });
  }

  async getPendingInvitationsForEmail(email: string): Promise<ManagerArtist[]> {
    return withDatabaseRetry(async () => {
      return db.select()
        .from(managerArtists)
        .where(and(
          eq(managerArtists.invitedEmail, email),
          eq(managerArtists.invitationStatus, 'pending')
        ));
    });
  }

  async inviteArtist(managerId: number, data: { invitedEmail: string; permissions?: string; commissionRate?: string }): Promise<ManagerArtist> {
    return withDatabaseRetry(async () => {
      const token = crypto.randomUUID();
      const [result] = await db.insert(managerArtists).values({
        managerId,
        invitedEmail: data.invitedEmail,
        permissions: (data.permissions as 'view' | 'edit' | 'admin') || 'edit',
        commissionRate: data.commissionRate || '15',
        invitationToken: token,
        invitationStatus: 'pending',
        invitedAt: new Date(),
        createdAt: new Date(),
      }).returning();
      return result;
    });
  }

  async addManualArtist(managerId: number, data: { artistName: string; email?: string; genre?: string; notes?: string; permissions?: string; commissionRate?: string }): Promise<ManagerArtist> {
    return withDatabaseRetry(async () => {
      const [result] = await db.insert(managerArtists).values({
        managerId,
        invitedEmail: data.email || `manual-${Date.now()}@jamjarpro.local`,
        permissions: (data.permissions as 'view' | 'edit' | 'admin') || 'view',
        commissionRate: data.commissionRate || '15',
        invitationStatus: 'accepted',
        isManualEntry: true,
        manualArtistName: data.artistName,
        manualArtistGenre: data.genre || null,
        manualArtistNotes: data.notes || null,
        isActive: true,
        acceptedAt: new Date(),
        createdAt: new Date(),
      }).returning();
      return result;
    });
  }

  async acceptInvitation(id: number, artistId: number): Promise<ManagerArtist> {
    return withDatabaseRetry(async () => {
      const [result] = await db.update(managerArtists)
        .set({
          artistId,
          invitationStatus: 'accepted',
          acceptedAt: new Date(),
        })
        .where(eq(managerArtists.id, id))
        .returning();
      return result;
    });
  }

  async declineInvitation(id: number): Promise<ManagerArtist> {
    return withDatabaseRetry(async () => {
      const [result] = await db.update(managerArtists)
        .set({
          invitationStatus: 'declined',
        })
        .where(eq(managerArtists.id, id))
        .returning();
      return result;
    });
  }

  async updateManagedArtist(id: number, data: Partial<{ permissions: string; commissionRate: string; isActive: boolean }>): Promise<ManagerArtist> {
    return withDatabaseRetry(async () => {
      const updateData: any = {};
      if (data.permissions) updateData.permissions = data.permissions;
      if (data.commissionRate) updateData.commissionRate = data.commissionRate;
      if (typeof data.isActive === 'boolean') updateData.isActive = data.isActive;

      const [result] = await db.update(managerArtists)
        .set(updateData)
        .where(eq(managerArtists.id, id))
        .returning();
      return result;
    });
  }

  async removeManagedArtist(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(managerArtists).where(eq(managerArtists.id, id));
    });
  }

  async getMileageLogsByUserId(userId: number): Promise<MileageLog[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(mileageLogs)
        .where(eq(mileageLogs.userId, userId))
        .orderBy(desc(mileageLogs.date));
    });
  }

  async getMileageLogById(id: number): Promise<MileageLog | undefined> {
    return withDatabaseRetry(async () => {
      const [log] = await db.select().from(mileageLogs).where(eq(mileageLogs.id, id));
      return log;
    });
  }

  async getMileageLogsByGigId(gigId: number): Promise<MileageLog[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(mileageLogs)
        .where(eq(mileageLogs.gigId, gigId))
        .orderBy(desc(mileageLogs.date));
    });
  }

  async createMileageLog(log: InsertMileageLog & { userId: number; allowanceAmount: number; expenseId?: number }): Promise<MileageLog> {
    return withDatabaseRetry(async () => {
      const [result] = await db.insert(mileageLogs).values({
        userId: log.userId,
        gigId: log.gigId ?? null,
        date: log.date,
        origin: log.origin,
        destination: log.destination,
        distanceMiles: String(log.distanceMiles),
        purpose: log.purpose ?? 'gig_travel',
        notes: log.notes ?? null,
        allowanceAmount: String(log.allowanceAmount),
        expenseId: log.expenseId ?? null,
      }).returning();
      return result;
    });
  }

  async updateMileageLog(id: number, data: Partial<InsertMileageLog>): Promise<MileageLog> {
    return withDatabaseRetry(async () => {
      const updateData: any = {};
      if (data.date !== undefined) updateData.date = data.date;
      if (data.origin !== undefined) updateData.origin = data.origin;
      if (data.destination !== undefined) updateData.destination = data.destination;
      if (data.distanceMiles !== undefined) updateData.distanceMiles = String(data.distanceMiles);
      if (data.purpose !== undefined) updateData.purpose = data.purpose;
      if (data.notes !== undefined) updateData.notes = data.notes;
      if (data.gigId !== undefined) updateData.gigId = data.gigId;

      const [result] = await db.update(mileageLogs)
        .set(updateData)
        .where(eq(mileageLogs.id, id))
        .returning();
      return result;
    });
  }

  async deleteMileageLog(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(mileageLogs).where(eq(mileageLogs.id, id));
    });
  }

  async getTotalMilesByUserId(userId: number, taxYear?: string): Promise<number> {
    return withDatabaseRetry(async () => {
      let query = db.select({
        total: sql<number>`COALESCE(SUM(${mileageLogs.distanceMiles}), 0)`
      }).from(mileageLogs).where(eq(mileageLogs.userId, userId));

      const results = await query;
      return Number(results[0]?.total ?? 0);
    });
  }

  async getClientsByUserId(userId: number): Promise<Client[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(clients)
        .where(eq(clients.userId, userId))
        .orderBy(asc(clients.name));
    });
  }

  async getClientById(id: number): Promise<Client | undefined> {
    return withDatabaseRetry(async () => {
      const [client] = await db.select().from(clients).where(eq(clients.id, id));
      return client;
    });
  }

  async createClient(client: InsertClient & { userId: number }): Promise<Client> {
    return withDatabaseRetry(async () => {
      const [result] = await db.insert(clients).values({
        userId: client.userId,
        name: client.name,
        email: client.email ?? null,
        phone: client.phone ?? null,
        address: client.address ?? null,
        notes: client.notes ?? null,
      }).returning();
      return result;
    });
  }

  async updateClient(id: number, data: Partial<InsertClient>): Promise<Client> {
    return withDatabaseRetry(async () => {
      const updateData: any = { updatedAt: new Date() };
      if (data.name !== undefined) updateData.name = data.name;
      if (data.email !== undefined) updateData.email = data.email;
      if (data.phone !== undefined) updateData.phone = data.phone;
      if (data.address !== undefined) updateData.address = data.address;
      if (data.notes !== undefined) updateData.notes = data.notes;
      const [result] = await db.update(clients).set(updateData).where(eq(clients.id, id)).returning();
      return result;
    });
  }

  async deleteClient(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(clients).where(eq(clients.id, id));
    });
  }

  async getQuotesByUserId(userId: number): Promise<Quote[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(quotes).where(eq(quotes.userId, userId)).orderBy(desc(quotes.createdAt));
    });
  }

  async getQuoteById(id: number): Promise<Quote | undefined> {
    return withDatabaseRetry(async () => {
      const [quote] = await db.select().from(quotes).where(eq(quotes.id, id));
      return quote;
    });
  }

  async getQuoteByToken(token: string): Promise<Quote | undefined> {
    return withDatabaseRetry(async () => {
      const [quote] = await db.select().from(quotes).where(eq(quotes.publicToken, token));
      return quote;
    });
  }

  async createQuote(data: InsertQuote & { userId: number; quoteNumber: string }): Promise<Quote> {
    type QuoteStatus = "draft" | "sent" | "accepted" | "declined" | "expired" | "converted";
    const validStatuses: QuoteStatus[] = ["draft", "sent", "accepted", "declined", "expired", "converted"];
    const rawStatus = data.status as string | null | undefined;
    const status: QuoteStatus = (rawStatus && validStatuses.includes(rawStatus as QuoteStatus))
      ? (rawStatus as QuoteStatus)
      : "draft";

    return withDatabaseRetry(async () => {
      const [quote] = await db.insert(quotes).values({
        userId: data.userId,
        quoteNumber: data.quoteNumber,
        gigId: data.gigId ?? null,
        clientId: data.clientId ?? null,
        clientName: data.clientName,
        clientEmail: data.clientEmail ?? null,
        clientPhone: data.clientPhone ?? null,
        clientAddress: data.clientAddress ?? null,
        title: data.title,
        lineItems: data.lineItems ?? '[]',
        subtotal: String(data.subtotal ?? 0),
        taxAmount: String(data.taxAmount ?? 0),
        totalAmount: String(data.totalAmount ?? 0),
        notes: data.notes ?? null,
        validUntil: (data.validUntil && data.validUntil !== '') ? data.validUntil : null,
        status,
      }).returning();
      return quote;
    });
  }

  async updateQuote(id: number, data: Partial<Quote>): Promise<Quote> {
    type QuoteUpdateFields = {
      gigId?: number | null;
      clientId?: number | null;
      clientName?: string;
      clientEmail?: string | null;
      clientPhone?: string | null;
      clientAddress?: string | null;
      title?: string;
      lineItems?: string;
      subtotal?: string;
      taxAmount?: string;
      totalAmount?: string;
      notes?: string | null;
      validUntil?: string | null;
      status?: "draft" | "sent" | "accepted" | "declined" | "expired" | "converted";
      sentDate?: Date | null;
      respondedDate?: Date | null;
      convertedInvoiceId?: number | null;
      publicToken?: string | null;
    };
    return withDatabaseRetry(async () => {
      const updateData: QuoteUpdateFields = {};
      if (data.gigId !== undefined) updateData.gigId = data.gigId;
      if (data.clientId !== undefined) updateData.clientId = data.clientId;
      if (data.clientName !== undefined) updateData.clientName = data.clientName;
      if (data.clientEmail !== undefined) updateData.clientEmail = data.clientEmail;
      if (data.clientPhone !== undefined) updateData.clientPhone = data.clientPhone;
      if (data.clientAddress !== undefined) updateData.clientAddress = data.clientAddress;
      if (data.title !== undefined) updateData.title = data.title;
      if (data.lineItems !== undefined) updateData.lineItems = data.lineItems;
      if (data.subtotal !== undefined) updateData.subtotal = data.subtotal;
      if (data.taxAmount !== undefined) updateData.taxAmount = data.taxAmount;
      if (data.totalAmount !== undefined) updateData.totalAmount = data.totalAmount;
      if (data.notes !== undefined) updateData.notes = data.notes;
      if (data.validUntil !== undefined) updateData.validUntil = (data.validUntil && data.validUntil !== '') ? data.validUntil : null;
      if (data.status !== undefined) updateData.status = data.status as QuoteUpdateFields['status'];
      if (data.sentDate !== undefined) updateData.sentDate = data.sentDate;
      if (data.respondedDate !== undefined) updateData.respondedDate = data.respondedDate;
      if (data.convertedInvoiceId !== undefined) updateData.convertedInvoiceId = data.convertedInvoiceId;
      if (data.publicToken !== undefined) updateData.publicToken = data.publicToken;
      const [quote] = await db.update(quotes).set(updateData).where(eq(quotes.id, id)).returning();
      return quote;
    });
  }

  async deleteQuote(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(quotes).where(eq(quotes.id, id));
    });
  }

  async declineQuoteAtomically(quoteId: number, now: Date): Promise<Quote | null> {
    return withDatabaseRetry(async () => {
      const [updated] = await db
        .update(quotes)
        .set({ status: "declined", respondedDate: now })
        .where(and(eq(quotes.id, quoteId), eq(quotes.status, "sent")))
        .returning();
      return updated ?? null;
    });
  }

  async markExpiredQuotes(userId: number): Promise<void> {
    const today = new Date().toISOString().slice(0, 10);
    return withDatabaseRetry(async () => {
      await db.update(quotes)
        .set({ status: "expired" })
        .where(
          and(
            eq(quotes.userId, userId),
            eq(quotes.status, "sent"),
            sql`${quotes.validUntil} IS NOT NULL AND ${quotes.validUntil} < ${today}`
          )
        );
    });
  }

  async acceptQuoteAtomically(
    quoteId: number,
    now: Date,
    invoiceData: InsertInvoice & { userId: number; invoiceNumber: string }
  ): Promise<{ quote: Quote; invoiceId: number }> {
    return withDatabaseRetry(async () => {
      return db.transaction(async (tx) => {
        // Conditional status transition: only succeeds if quote is still 'sent'
        const [claimed] = await tx
          .update(quotes)
          .set({ status: "accepted", respondedDate: now })
          .where(and(eq(quotes.id, quoteId), eq(quotes.status, "sent")))
          .returning();

        if (!claimed) {
          throw new Error("ALREADY_RESPONDED");
        }

        // Create the draft invoice inside the same transaction
        const [invoice] = await tx.insert(invoices).values({
          userId: invoiceData.userId,
          invoiceNumber: invoiceData.invoiceNumber,
          gigId: invoiceData.gigId ?? null,
          clientId: invoiceData.clientId ?? null,
          clientName: invoiceData.clientName,
          clientEmail: invoiceData.clientEmail ?? null,
          clientPhone: invoiceData.clientPhone ?? null,
          clientAddress: invoiceData.clientAddress ?? null,
          issueDate: invoiceData.issueDate,
          dueDate: invoiceData.dueDate,
          amount: String(invoiceData.amount),
          taxAmount: String(invoiceData.taxAmount ?? 0),
          totalAmount: String(invoiceData.totalAmount),
          paymentTerms: invoiceData.paymentTerms ?? null,
          notes: invoiceData.notes ?? null,
          status: "draft",
        }).returning();

        // Link the invoice back to the quote (still within transaction)
        const [updated] = await tx
          .update(quotes)
          .set({ convertedInvoiceId: invoice.id })
          .where(eq(quotes.id, quoteId))
          .returning();

        return { quote: updated, invoiceId: invoice.id };
      });
    });
  }

  // ─── Band Member Roster ────────────────────────────────────────────────────

  async getBandMembersByUserId(userId: number): Promise<BandMember[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(bandMembers).where(eq(bandMembers.userId, userId)).orderBy(asc(bandMembers.name));
    });
  }

  async getBandMemberById(id: number): Promise<BandMember | undefined> {
    return withDatabaseRetry(async () => {
      const [member] = await db.select().from(bandMembers).where(eq(bandMembers.id, id));
      return member;
    });
  }

  async createBandMember(data: Omit<InsertBandMember, 'id' | 'createdAt' | 'updatedAt'> & { userId: number }): Promise<BandMember> {
    return withDatabaseRetry(async () => {
      const [member] = await db.insert(bandMembers).values({
        userId: data.userId,
        name: data.name,
        role: data.role,
        defaultFee: data.defaultFee ? String(data.defaultFee) : null,
        feeType: data.feeType ?? "fixed",
        email: data.email ?? null,
        phone: data.phone ?? null,
        notes: data.notes ?? null,
      }).returning();
      return member;
    });
  }

  async updateBandMember(id: number, data: Partial<Omit<BandMember, 'id' | 'userId' | 'createdAt'>>): Promise<BandMember> {
    return withDatabaseRetry(async () => {
      const updateFields: Record<string, unknown> = { updatedAt: new Date() };
      if (data.name !== undefined) updateFields.name = data.name;
      if (data.role !== undefined) updateFields.role = data.role;
      if (data.defaultFee !== undefined) updateFields.defaultFee = data.defaultFee;
      if (data.feeType !== undefined) updateFields.feeType = data.feeType;
      if (data.email !== undefined) updateFields.email = data.email;
      if (data.phone !== undefined) updateFields.phone = data.phone;
      if (data.notes !== undefined) updateFields.notes = data.notes;
      const [member] = await db.update(bandMembers).set(updateFields).where(eq(bandMembers.id, id)).returning();
      return member;
    });
  }

  async deleteBandMember(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(bandMembers).where(eq(bandMembers.id, id));
    });
  }

  // ─── Gig Member Payments ───────────────────────────────────────────────────

  async getGigMemberPayments(gigId: number): Promise<GigMemberPayment[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(gigMemberPayments).where(eq(gigMemberPayments.gigId, gigId)).orderBy(asc(gigMemberPayments.createdAt));
    });
  }

  async getGigMemberPaymentById(id: number): Promise<GigMemberPayment | undefined> {
    return withDatabaseRetry(async () => {
      const [payment] = await db.select().from(gigMemberPayments).where(eq(gigMemberPayments.id, id));
      return payment;
    });
  }

  async createGigMemberPayment(gigId: number, data: Omit<InsertGigMemberPayment, 'id' | 'gigId' | 'createdAt'>): Promise<GigMemberPayment> {
    return withDatabaseRetry(async () => {
      const [payment] = await db.insert(gigMemberPayments).values({
        gigId,
        bandMemberId: data.bandMemberId ?? null,
        name: data.name,
        role: data.role,
        agreedFee: String(data.agreedFee ?? 0),
        feeType: data.feeType ?? "fixed",
        isPaid: data.isPaid ?? false,
        paidDate: data.paidDate ? new Date(String(data.paidDate)) : null,
        notes: data.notes ?? null,
      }).returning();
      return payment;
    });
  }

  async updateGigMemberPayment(id: number, data: Partial<Omit<GigMemberPayment, 'id' | 'gigId' | 'createdAt'>>): Promise<GigMemberPayment> {
    return withDatabaseRetry(async () => {
      const updateFields: Record<string, unknown> = {};
      if (data.name !== undefined) updateFields.name = data.name;
      if (data.role !== undefined) updateFields.role = data.role;
      if (data.agreedFee !== undefined) updateFields.agreedFee = data.agreedFee;
      if (data.feeType !== undefined) updateFields.feeType = data.feeType;
      if (data.isPaid !== undefined) updateFields.isPaid = data.isPaid;
      if (data.paidDate !== undefined) updateFields.paidDate = data.paidDate;
      if (data.notes !== undefined) updateFields.notes = data.notes;
      if (data.bandMemberId !== undefined) updateFields.bandMemberId = data.bandMemberId;
      const [payment] = await db.update(gigMemberPayments).set(updateFields).where(eq(gigMemberPayments.id, id)).returning();
      return payment;
    });
  }

  async deleteGigMemberPayment(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(gigMemberPayments).where(eq(gigMemberPayments.id, id));
    });
  }

  // ─── Content Submissions ───────────────────────────────────────────────────

  async ensureSubmissionToken(userId: number): Promise<string> {
    return withDatabaseRetry(async () => {
      const [user] = await db.select({ submissionToken: users.submissionToken })
        .from(users).where(eq(users.id, userId));
      if (user?.submissionToken) return user.submissionToken;
      const token = crypto.randomUUID().replace(/-/g, '');
      const [updated] = await db.update(users)
        .set({ submissionToken: token })
        .where(eq(users.id, userId))
        .returning({ submissionToken: users.submissionToken });
      return updated.submissionToken!;
    });
  }

  async regenerateSubmissionToken(userId: number): Promise<string> {
    return withDatabaseRetry(async () => {
      const token = crypto.randomUUID().replace(/-/g, '');
      const [updated] = await db.update(users)
        .set({ submissionToken: token })
        .where(eq(users.id, userId))
        .returning({ submissionToken: users.submissionToken });
      return updated.submissionToken!;
    });
  }

  async getUserBySubmissionToken(token: string): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      const [user] = await db.select().from(users).where(eq(users.submissionToken, token));
      return user;
    });
  }

  async createContentSubmission(data: InsertContentSubmission): Promise<ContentSubmission> {
    return withDatabaseRetry(async () => {
      const [result] = await db.insert(contentSubmissions).values(data).returning();
      return result;
    });
  }

  async getContentSubmissionById(id: number): Promise<ContentSubmission | undefined> {
    return withDatabaseRetry(async () => {
      const [result] = await db.select().from(contentSubmissions).where(eq(contentSubmissions.id, id));
      return result;
    });
  }

  async getContentSubmissionsByManagerId(managerId: number): Promise<ContentSubmission[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(contentSubmissions)
        .where(eq(contentSubmissions.managerId, managerId))
        .orderBy(desc(contentSubmissions.createdAt));
    });
  }

  async getContentSubmissionsForRoster(managerId: number): Promise<ContentSubmission[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(contentSubmissions)
        .where(and(
          eq(contentSubmissions.managerId, managerId),
          sql`(${contentSubmissions.status} = 'approved' OR ${contentSubmissions.isDistributed} = true)`
        ))
        .orderBy(desc(contentSubmissions.createdAt));
    });
  }

  async updateContentSubmission(
    id: number,
    data: Partial<Pick<ContentSubmission, 'status' | 'managerNotes' | 'isDistributed'>>
  ): Promise<ContentSubmission> {
    return withDatabaseRetry(async () => {
      const updateData: Record<string, unknown> = {};
      if (data.status !== undefined) updateData.status = data.status;
      if (data.managerNotes !== undefined) updateData.managerNotes = data.managerNotes;
      if (data.isDistributed !== undefined) updateData.isDistributed = data.isDistributed;
      const [result] = await db.update(contentSubmissions)
        .set(updateData)
        .where(eq(contentSubmissions.id, id))
        .returning();
      return result;
    });
  }

  async deleteContentSubmission(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(contentSubmissions).where(eq(contentSubmissions.id, id));
    });
  }

  // ─── Notifications ─────────────────────────────────────────────────────────

  async createNotification(data: InsertNotification): Promise<Notification> {
    return withDatabaseRetry(async () => {
      const [result] = await db.insert(notifications).values(data).returning();
      return result;
    });
  }

  async getNotificationsByUserId(userId: number): Promise<Notification[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt));
    });
  }

  async getUnreadNotificationCount(userId: number): Promise<number> {
    return withDatabaseRetry(async () => {
      const [row] = await db.select({
        count: sql<number>`COUNT(*)::int`
      }).from(notifications)
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
      return Number(row?.count ?? 0);
    });
  }

  async markNotificationRead(id: number, userId: number): Promise<Notification | undefined> {
    return withDatabaseRetry(async () => {
      const [result] = await db.update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
        .returning();
      return result;
    });
  }

  async markAllNotificationsRead(userId: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    });
  }

  // ─── Documents ──────────────────────────────────────────────────────────────

  async getDocumentById(id: number): Promise<Document | undefined> {
    return withDatabaseRetry(async () => {
      const [doc] = await db.select().from(documents).where(eq(documents.id, id));
      return doc;
    });
  }

  async getDocumentsByUserId(userId: number): Promise<Document[]> {
    return withDatabaseRetry(async () => {
      return db.select().from(documents)
        .where(eq(documents.userId, userId))
        .orderBy(desc(documents.createdAt));
    });
  }

  async createDocument(data: InsertDocument & { userId: number }): Promise<Document> {
    return withDatabaseRetry(async () => {
      const [doc] = await db.insert(documents).values(data).returning();
      return doc;
    });
  }

  async updateDocument(id: number, data: Partial<InsertDocument>): Promise<Document> {
    return withDatabaseRetry(async () => {
      const [doc] = await db.update(documents)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(documents.id, id))
        .returning();
      return doc;
    });
  }

  async deleteDocument(id: number): Promise<void> {
    return withDatabaseRetry(async () => {
      await db.delete(documents).where(eq(documents.id, id));
    });
  }
}

// Create and export a storage instance
export const storage = new DatabaseStorage();