import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as UserType, insertUserSchema } from "@shared/schema";
import { z } from "zod";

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
        
        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }),
  );

  // Optimized serialization - store minimal user data in session
  passport.serializeUser((user, done) => {
    // Store user data directly in session to avoid database lookups
    const sessionUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      subscriptionStatus: user.subscriptionStatus,
      subscriptionTier: user.subscriptionTier
    };
    done(null, sessionUser);
  });
  
  passport.deserializeUser(async (sessionUser: any, done) => {
    try {
      // Return cached user data without database lookup
      done(null, sessionUser);
    } catch (error) {
      done(error);
    }
  });

  // Authentication routes
  app.post("/api/register", async (req, res, next) => {
    console.log('Registration request received with body:', JSON.stringify(req.body));
    
    // Direct validation of required fields, bypassing zod for reliability
    const { username, email, password, fullName } = req.body;
    
    // Super strict validation to ensure nothing is missing
    if (!username) {
      return res.status(400).json({ error: "Username is required" });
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
      
      console.log('Creating user with final data:', userData);
      
      try {
        const user = await storage.createUser(userData);
        console.log('User created successfully:', user);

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

  app.post("/api/login", (req, res, next) => {
    console.log('Login request received with body:', JSON.stringify(req.body));
    
    const { username, password } = req.body;
    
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
}
