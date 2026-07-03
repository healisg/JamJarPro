import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Express } from "express";
import session from "express-session";
import rateLimit from "express-rate-limit";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as UserType, insertUserSchema } from "@shared/schema";
import { z } from "zod";
import { EmailService } from "./email-service";

// Rate limiters for public authentication/account-recovery endpoints.
// These are per-IP and intentionally strict — they exist to slow down
// credential stuffing, password spraying, and reset-token/email abuse
// against publicly reachable auth routes.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please try again later." },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many registration attempts. Please try again later." },
});

const accountRecoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please try again later." },
});

declare global {
  namespace Express {
    interface User extends UserType {}
  }
}

const scryptAsync = promisify(scrypt);

// Password hashing and verification functions
async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// Extended schema for registration with validation
const registerSchema = insertUserSchema.extend({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export function setupAuth(app: Express) {
  const SESSION_SECRET = process.env.SESSION_SECRET || "jamjar-secret-key";
  
  const sessionSettings: session.SessionOptions = {
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
      httpOnly: true,
      sameSite: 'lax'
    },
    // Optimize session handling for maximum performance
    rolling: true, // Reset expiry on activity
    name: 'jamjar.sid', // Custom session name
    // Fast session cleanup
    unset: 'destroy'
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  // Configure Passport local strategy
  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        // Optimized user lookup - single call for username or email
        let user = await storage.getUserByUsernameOrEmail(username);
        
        if (!user || !(await comparePasswords(password, user.password))) {
          return done(null, false, { message: "Invalid username or password" });
        }
        
        // Check if account is soft-deleted (pending deletion)
        if (user.deletedAt) {
          const deletedAt = new Date(user.deletedAt);
          const thirtyDaysLater = new Date(deletedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
          const daysRemaining = Math.ceil((thirtyDaysLater.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
          
          if (daysRemaining > 0) {
            return done(null, false, { 
              message: `Account pending deletion. You have ${daysRemaining} days to restore it. Contact support or use the restore option.`
            });
          } else {
            // Grace period expired - account should be permanently deleted
            return done(null, false, { message: "This account has been permanently deleted" });
          }
        }
        
        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }),
  );

  // Configure Google OAuth strategy
  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
  const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
  
  // Get callback URL based on environment
  const getGoogleCallbackUrl = () => {
    // Always use custom domain when set (works for both dev and production)
    if (process.env.CUSTOM_DOMAIN) {
      return `https://${process.env.CUSTOM_DOMAIN}/api/auth/google/callback`;
    }
    // Fallback to Replit domain
    if (process.env.REPLIT_DOMAINS) {
      const domains = process.env.REPLIT_DOMAINS.split(',');
      return `https://${domains[0]}/api/auth/google/callback`;
    }
    return 'http://localhost:5000/api/auth/google/callback';
  };

  if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
    const authCallbackUrl = getGoogleCallbackUrl();
    console.log('[Auth] Configuring Google OAuth strategy');
    console.log('[Auth] NODE_ENV:', process.env.NODE_ENV);
    console.log('[Auth] CUSTOM_DOMAIN:', process.env.CUSTOM_DOMAIN);
    console.log('[Auth] Auth callback URL:', authCallbackUrl);
    passport.use(
      new GoogleStrategy(
        {
          clientID: GOOGLE_CLIENT_ID,
          clientSecret: GOOGLE_CLIENT_SECRET,
          callbackURL: authCallbackUrl,
          scope: ['profile', 'email'],
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            const googleId = profile.id;
            const email = profile.emails?.[0]?.value;
            const fullName = profile.displayName;
            const profileImage = profile.photos?.[0]?.value;

            // First, check if user exists with this Google ID
            let user = await storage.getUserByGoogleId(googleId);
            
            if (user) {
              // User already linked with Google, return them
              return done(null, user);
            }

            // Check if user exists with this email
            if (email) {
              user = await storage.getUserByEmail(email);
              if (user) {
                // Link Google account to existing user
                user = await storage.linkGoogleAccount(user.id, googleId);
                // Update profile image if available and not set
                if (profileImage && !user.profileImage) {
                  user = await storage.updateUser(user.id, { profileImage });
                }
                return done(null, user);
              }
            }

            // Create new user with Google info — ensure URL-safe username
            const rawUsername = (email?.split('@')[0] || googleId) + '_' + Date.now().toString(36);
            const username = rawUsername.toLowerCase().replace(/[^a-z0-9_-]/g, '_').substring(0, 50);
            const randomPassword = randomBytes(32).toString('hex');
            const hashedPassword = await hashPassword(randomPassword);

            user = await storage.createUser({
              username,
              email: email || `${googleId}@google.user`,
              password: hashedPassword,
              fullName: fullName || null,
              profileImage: profileImage || null,
            });

            // Link Google ID to the new user
            user = await storage.linkGoogleAccount(user.id, googleId);

            return done(null, user);
          } catch (error) {
            console.error('[Auth] Google OAuth error:', error);
            return done(error as Error);
          }
        }
      )
    );
  } else {
    console.log('[Auth] Google OAuth not configured - missing credentials');
  }

  // Serialization — store only the user ID in the session cookie.
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  // Deserialization — fetch the full, up-to-date user from the DB on every
  // authenticated request so the session is always canonical (including
  // fields like onboardingDismissed that may change between requests).
  // Accepts either a numeric ID (new format) or a legacy session object that
  // contains an `id` property (old format from before this refactor).
  passport.deserializeUser(async (serialized: number | { id: number }, done) => {
    try {
      const id = typeof serialized === "object" ? serialized.id : serialized;
      const user = await storage.getUser(id);
      done(null, user || false);
    } catch (error) {
      done(error);
    }
  });

  // Authentication routes
  app.post("/api/register", registerLimiter, async (req, res, next) => {
    const { password: _omitPw, confirmPassword: _omitCpw, ...bodyForLogging } = req.body || {};
    console.log('Registration request received:', JSON.stringify(bodyForLogging));
    
    // Direct validation of required fields, bypassing zod for reliability
    const { username, email, password, fullName } = req.body;
    
    // Super strict validation to ensure nothing is missing
    if (!username) {
      return res.status(400).json({ error: "Username is required" });
    }

    const nameRegex = /^[a-zA-Z0-9 '_-]+$/;
    if (!nameRegex.test(username)) {
      return res.status(400).json({ error: "Name may only contain letters, numbers, spaces, hyphens, underscores, and apostrophes" });
    }
    
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }
    
    if (!password) {
      return res.status(400).json({ error: "Password is required" });
    }
    
    try {
      // Check if username or email already exists
      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ error: "Username already taken" });
      }
      
      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) {
        return res.status(400).json({ error: "Email already registered" });
      }
      
      // Password validation
      if (password.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }
      
      // Email validation (basic format check)
      if (!email.includes('@')) {
        return res.status(400).json({ error: "Invalid email format" });
      }
      
      console.log('Creating user with data:', {
        username,
        email,
        fullName: fullName || null
      });
      
      // Create user with hashed password - direct approach without validation layers
      const hashedPassword = await hashPassword(password);
      
      const userData = {
        username,
        email,
        fullName: fullName || null,
        password: hashedPassword
      };
      
      try {
        const user = await storage.createUser(userData);
        console.log('User created successfully:', user.id);

        // Log the user in
        req.login(user, (err) => {
          if (err) {
            console.error('Login after registration error:', err);
            return next(err);
          }
          
          console.log('User logged in after registration');
          
          // Create welcome activity asynchronously without blocking
          setImmediate(() => {
            storage.createActivity({
              userId: user.id,
              action: "registered",
              entityType: "user",
              entityId: user.id,
              details: "Welcome to JamJar!"
            }).catch(console.error);
          });
          
          // Return user without password
          const { password, ...userWithoutPassword } = user;
          res.status(201).json(userWithoutPassword);
        });
      } catch (error) {
        console.error('User creation error:', error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return res.status(500).json({ error: `Failed to create user: ${errorMessage}` });
      }
    } catch (error) {
      console.error('Registration error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Registration failed: ${errorMessage}` });
    }
  });

  app.post("/api/login", loginLimiter, (req, res, next) => {
    const { username, password } = req.body;
    console.log('Login request received for username:', username);
    
    if (!username) {
      return res.status(400).json({ error: "Username is required" });
    }
    
    if (!password) {
      return res.status(400).json({ error: "Password is required" });
    }
  
    passport.authenticate("local", (err: Error | null, user: any, info: any) => {
      if (err) {
        console.error('Login authentication error:', err);
        return next(err);
      }
      
      if (!user) {
        console.error('Login failed, no user found');
        return res.status(401).json({ error: info?.message || "Invalid username or password" });
      }
      
      req.login(user, (loginErr) => {
        if (loginErr) {
          console.error('Login session error:', loginErr);
          return next(loginErr);
        }
        
        console.log('User logged in successfully:', user.id);
        
        // Log login activity asynchronously without blocking response
        setImmediate(() => {
          storage.createActivity({
            userId: user.id,
            action: "logged_in",
            entityType: "user",
            entityId: user.id,
            details: "Logged in successfully"
          }).catch(console.error);
        });
        
        // Return user without password immediately
        const { password, ...userWithoutPassword } = user;
        return res.json(userWithoutPassword);
      });
    })(req, res, next);
  });

  // Google OAuth routes
  app.get("/api/auth/google", (req, res, next) => {
    console.log('[Auth] Starting Google OAuth flow');
    // `state: true` isn't in the current @types definitions for this strategy
    // but is supported at runtime by passport-oauth2 to bind the flow to this
    // session and reject forged/replayed callbacks (login CSRF protection).
    passport.authenticate("google", { 
      scope: ["profile", "email"],
      prompt: "select_account",  // Always show account chooser
      state: true
    } as any)(req, res, next);
  });

  app.get("/api/auth/google/callback", (req, res, next) => {
    console.log('[Auth] Google OAuth callback received');
    passport.authenticate("google", { 
      failureRedirect: "/auth?error=google_auth_failed",
      session: true,
      state: true // Reject callbacks whose state wasn't issued to this session
    } as any)(req, res, (err: any) => {
      if (err) {
        console.error('[Auth] Google OAuth callback error:', err);
        return res.redirect("/auth?error=google_auth_failed");
      }
      
      console.log('[Auth] Google OAuth successful, redirecting to app');
      
      // Log activity asynchronously
      if (req.user) {
        setImmediate(() => {
          storage.createActivity({
            userId: req.user!.id,
            action: "logged_in",
            entityType: "user",
            entityId: req.user!.id,
            details: "Logged in via Google"
          }).catch(console.error);
        });
      }
      
      res.redirect("/app");
    });
  });

  app.post("/api/logout", (req, res, next) => {
    if (req.isAuthenticated()) {
      const userId = req.user.id;
      
      // Log logout activity asynchronously without blocking response
      setImmediate(() => {
        storage.createActivity({
          userId,
          action: "logged_out",
          entityType: "user",
          entityId: userId,
          details: "Logged out successfully"
        }).catch(console.error);
      });
    }
    
    // Ultra-fast logout - respond immediately, cleanup asynchronously
    res.sendStatus(200);
    
    // Cleanup session asynchronously without blocking response
    setImmediate(() => {
      req.logout((err) => {
        if (err) console.error('Logout error:', err);
        req.session.destroy(() => {
          // Session cleanup complete
        });
      });
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }
    
    // Return user without password
    const { password, ...userWithoutPassword } = req.user;
    res.json(userWithoutPassword);
  });

  // Delete account endpoint (soft delete with 30-day grace period)
  app.delete("/api/user", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }

    try {
      const userId = req.user.id;
      
      // Log the account deletion activity
      console.log(`[Auth] User ${userId} requested account deletion (30-day grace period)`);
      
      // Soft delete the user - sets deletedAt timestamp
      await storage.softDeleteUser(userId);
      
      // Logout and destroy session
      req.logout((err) => {
        if (err) {
          console.error('[Auth] Logout error during account deletion:', err);
        }
        req.session.destroy((sessionErr) => {
          if (sessionErr) {
            console.error('[Auth] Session destroy error:', sessionErr);
          }
          res.json({ 
            message: "Account scheduled for deletion",
            deletionDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          });
        });
      });
    } catch (error) {
      console.error('[Auth] Account deletion error:', error);
      res.status(500).json({ error: "Failed to delete account" });
    }
  });

  // Restore account endpoint (for accounts within 30-day grace period)
  app.post("/api/user/restore", accountRecoveryLimiter, async (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    try {
      // Find user by email (including soft-deleted)
      const user = await storage.getUserByEmail(email);
      
      if (!user) {
        return res.status(404).json({ error: "Account not found" });
      }
      
      if (!user.deletedAt) {
        return res.status(400).json({ error: "Account is not pending deletion" });
      }
      
      // Check if within 30-day grace period
      const deletedAt = new Date(user.deletedAt);
      const thirtyDaysLater = new Date(deletedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
      
      if (new Date() > thirtyDaysLater) {
        return res.status(410).json({ error: "Account recovery period has expired" });
      }
      
      // Verify password
      const [hashed, salt] = user.password.split(".");
      const hashedBuf = Buffer.from(hashed, "hex");
      const suppliedBuf = (await scryptAsync(password, salt, 64)) as Buffer;
      
      if (!timingSafeEqual(hashedBuf, suppliedBuf)) {
        return res.status(401).json({ error: "Invalid password" });
      }
      
      // Restore the account
      const restoredUser = await storage.restoreUser(user.id);
      console.log(`[Auth] User ${user.id} restored their account`);
      
      // Log them in
      req.login(restoredUser, (err) => {
        if (err) {
          console.error('[Auth] Login error during account restoration:', err);
          return res.status(500).json({ error: "Account restored but login failed" });
        }
        
        const { password: _, ...userWithoutPassword } = restoredUser;
        res.json({ message: "Account restored successfully", user: userWithoutPassword });
      });
    } catch (error) {
      console.error('[Auth] Account restoration error:', error);
      res.status(500).json({ error: "Failed to restore account" });
    }
  });

  // Forgot password - request a reset email
  app.post("/api/auth/forgot-password", accountRecoveryLimiter, async (req, res) => {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    try {
      const user = await storage.getUserByEmail(email);

      // Always respond with success to avoid email enumeration
      if (!user) {
        return res.json({ message: "If an account exists for that email, a reset link has been sent." });
      }

      const token = randomBytes(32).toString("hex");
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await storage.setPasswordResetToken(user.id, token, expires);

      const baseUrl = process.env.CUSTOM_DOMAIN
        ? `https://${process.env.CUSTOM_DOMAIN}`
        : process.env.REPLIT_DOMAINS
        ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
        : 'http://localhost:5000';

      const resetUrl = `${baseUrl}/reset-password?token=${token}`;

      // Send email non-blocking
      setImmediate(() => {
        EmailService.sendPasswordResetEmail(user.email, resetUrl).catch(console.error);
      });

      console.log(`[Auth] Password reset requested for user ${user.id}`);
      res.json({ message: "If an account exists for that email, a reset link has been sent." });
    } catch (error) {
      console.error('[Auth] Forgot password error:', error);
      res.status(500).json({ error: "Failed to process request" });
    }
  });

  // Reset password - set a new password using a valid token
  app.post("/api/auth/reset-password", accountRecoveryLimiter, async (req, res) => {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ error: "Token and password are required" });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    try {
      const user = await storage.getUserByPasswordResetToken(token);

      if (!user) {
        return res.status(400).json({ error: "Invalid or expired reset token" });
      }

      const expires = user.passwordResetExpires ? new Date(user.passwordResetExpires) : null;
      if (!expires || expires < new Date()) {
        return res.status(400).json({ error: "Reset token has expired" });
      }

      const hashed = await hashPassword(password);
      await storage.updateUser(user.id, { password: hashed });
      await storage.setPasswordResetToken(user.id, null, null);

      console.log(`[Auth] Password reset successful for user ${user.id}`);
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error('[Auth] Reset password error:', error);
      res.status(500).json({ error: "Failed to reset password" });
    }
  });
}
