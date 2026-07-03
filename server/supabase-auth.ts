import { createClient } from '@supabase/supabase-js';
import { Request, Response, NextFunction } from 'express';
import { storage } from './storage';
import ws from 'ws';

// Initialize Supabase client
if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) {
  console.warn('Missing Supabase environment variables');
}

// Check that the URL is properly formatted
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

// Make sure the URL is properly formatted (should start with https://)
const formattedUrl = supabaseUrl?.startsWith('https://') 
  ? supabaseUrl 
  : supabaseUrl?.includes('://') 
    ? supabaseUrl 
    : `https://${supabaseUrl}`;

console.log('Supabase URL:', formattedUrl);

const supabase = createClient(
  formattedUrl || '',
  supabaseKey || '',
  { realtime: { transport: ws as any } }
);

// Middleware to verify Supabase token and set user
export async function verifySupabaseToken(req: Request, res: Response, next: NextFunction) {
  try {
    // First, check if the user is authenticated via session (traditional auth)
    if (req.user) {
      return next();
    }
    
    // Get Supabase token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token found, user is not authenticated
      return next();
    }
    
    const token = authHeader.split(' ')[1];
    
    // Skip Supabase verification if URL is malformed
    if (!supabaseUrl || !supabaseUrl.includes('supabase.co')) {
      console.warn('Supabase URL is malformed, skipping Supabase auth');
      return next();
    }
    
    // Verify token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return next();
    }
    
    // If token is valid, find or create user in our system
    let dbUser = await storage.getUserByEmail(user.email!);
    
    if (!dbUser) {
      // Generate a URL-safe username (only lowercase letters, numbers, hyphens, underscores)
      const rawUsername = user.user_metadata.username || user.email!.split('@')[0];
      const safeUsername = rawUsername.toLowerCase().replace(/[^a-z0-9_-]/g, '_').substring(0, 50);
      // Create user in our database
      dbUser = await storage.createUser({
        email: user.email!,
        username: safeUsername,
        fullName: user.user_metadata.full_name || null,
        password: '', // Not using passwords with Supabase auth
        profileImage: user.user_metadata.avatar_url || null,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        subscriptionStatus: 'free_trial',
        subscriptionEndDate: null,
        createdAt: new Date()
      });
      
      // Create welcome activity
      await storage.createActivity({
        userId: dbUser.id,
        action: "registered",
        entityType: "user",
        entityId: dbUser.id,
        details: "Welcome to JamJar!"
      });
    }
    
    // Set user on request
    req.user = dbUser;
    req.isAuthenticated = () => true;
    
    next();
  } catch (error) {
    console.error('Error verifying Supabase token:', error);
    next();
  }
}

// Helper function to check if a user is authenticated
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user || !req.isAuthenticated()) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}