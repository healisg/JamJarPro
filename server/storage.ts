import { users, expenses, gigs, activities } from "@shared/schema";
import { 
  User, 
  InsertUser,
  Gig,
  InsertGig,
  Expense,
  InsertExpense,
  Activity,
  InsertActivity
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

// Storage interface
export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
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
  private userIdCounter: number;
  private gigIdCounter: number;
  private expenseIdCounter: number;
  private activityIdCounter: number;
  sessionStore: session.SessionStore;

  constructor() {
    this.users = new Map();
    this.gigs = new Map();
    this.expenses = new Map();
    this.activities = new Map();
    this.userIdCounter = 1;
    this.gigIdCounter = 1;
    this.expenseIdCounter = 1;
    this.activityIdCounter = 1;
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
    return userGigs.filter(gig => gig.status === 'pending').length;
  }

  async getGigCount(userId: number): Promise<number> {
    const userGigs = await this.getGigsByUserId(userId);
    return userGigs.length;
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

// Create and export a storage instance
export const storage = new MemStorage();
