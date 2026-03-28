import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { createCheckoutSession, handleWebhook, createCustomerPortalSession, createInvoicePaymentSession, getInvoiceByToken, verifyInvoicePayment } from "./stripe";
import { canCreateGig, getUserTier, TIER_LIMITS } from "./utils/subscription";
import { 
  insertGigSchema, 
  insertExpenseSchema,
  insertActivitySchema,
  insertInvoiceSchema,
  insertServiceSchema,
  insertGigServiceSchema,
  insertWaitlistSchema,
  insertLocationSchema,
  insertBookingEnquirySchema,
  Gig,
  Expense,
  Activity,
  Invoice,
  Service,
  GigService,
  Waitlist
} from "@shared/schema";
import Stripe from "stripe";
import multer from "multer";
import path from "path";
import fs from "fs";
import { generateICalFromGigs, generateICalForSingleGig, processICalFile, saveICalToTempFile } from "./calendar";
import {
  getAuthUrl,
  setCredentialsFromCode,
  exportGigsToGoogleCalendar,
  importEventsFromGoogleCalendar,
  verifyTokens
} from "./google-calendar";
import { checkTimeConflict } from "./utils/time-conflicts";
import { verifySupabaseToken } from "./supabase-auth";
import { EmailService } from "./email-service";
import { 
  calculateUKTax, 
  projectAnnualTax, 
  getCurrentTaxYear, 
  getAllTaxYears, 
  getTaxYearDateRange,
  isDateInTaxYear,
  getTaxYearConfig
} from "./utils/uk-tax";

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn('Missing STRIPE_SECRET_KEY - Stripe functionality will be limited');
}

// Initialize Stripe with API key if available
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

// Set up multer storage for file uploads
const invoiceStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), 'uploads/invoices');
    // Ensure the directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Create a unique filename with original extension
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  }
});

// File filter to allow only PDF and DOCX files
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedFileTypes = ['.pdf', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedFileTypes.includes(ext)) {
    return cb(null, true);
  }

  cb(new Error('Only PDF and DOCX files are allowed'));
};

const upload = multer({ 
  storage: invoiceStorage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max file size
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication routes (keeping for backwards compatibility)
  setupAuth(app);

  // Stripe webhook endpoint - MUST be before body parser middleware
  app.post('/api/stripe-webhook', express.raw({ type: 'application/json' }), handleWebhook);

  // Add Supabase authentication middleware for all API routes
  app.use('/api', verifySupabaseToken);

  // Serve static files from uploads directory
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // Serve downloads (Tax Checklist PDF etc.)
  app.use('/downloads', express.static(path.join(process.cwd(), 'uploads', 'downloads')));

  // Add user endpoint for Supabase auth
  app.get("/api/user", (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // Return user without sensitive information
    const { password, ...userWithoutPassword } = req.user;
    res.json(userWithoutPassword);
  });

  // Keep the old endpoint for backwards compatibility
  app.get("/api/user/supabase", (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // Return user without sensitive information
    const { password, ...userWithoutPassword } = req.user;
    res.json(userWithoutPassword);
  });

  // User profile update endpoint
  app.put("/api/user", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ error: "Not authenticated" });

    try {
      // Remove password field if present in the request
      const { password, ...updateData } = req.body;

      // If username is being changed, validate URL-safety
      if (updateData.username !== undefined) {
        const urlSafeUsernameRegex = /^[a-z0-9_-]+$/;
        if (!urlSafeUsernameRegex.test(updateData.username)) {
          return res.status(400).json({ error: "Username may only contain lowercase letters, numbers, hyphens, and underscores" });
        }
      }

      // Update the user
      const updatedUser = await storage.updateUser(req.user.id, updateData);

      // Return user without sensitive information
      const { password: _, ...userWithoutPassword } = updatedUser;

      // Create activity for profile update
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "profile",
        entityId: req.user.id,
        details: "Updated profile information"
      });

      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating user profile:", error);
      const message = error instanceof Error ? error.message : "Failed to update profile";
      res.status(400).json({ error: message });
    }
  });

  // Gigs endpoints
  app.get("/api/gigs", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const userGigs = await storage.getGigsByUserId(req.user.id);
      res.json(userGigs || []);
    } catch (error) {
      console.error("Error fetching gigs:", error);
      res.status(500).json({ error: "Failed to fetch gigs" });
    }
  });

  // Get a specific gig by ID
  app.get("/api/gigs/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const gigId = parseInt(req.params.id);
      if (isNaN(gigId)) {
        return res.status(400).json({ error: "Invalid gig ID" });
      }

      const gig = await storage.getGigById(gigId);

      if (!gig) {
        return res.status(404).json({ error: "Gig not found" });
      }

      // Make sure the user owns this gig
      if (gig.userId !== req.user.id) {
        return res.status(403).json({ error: "You don't have permission to view this gig" });
      }

      res.json(gig);
    } catch (error) {
      console.error("Error fetching gig:", error);
      res.status(500).json({ error: "Failed to fetch gig details" });
    }
  });

  // API endpoint to check for time conflicts
  app.post("/api/gigs/check-conflicts", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const { date, time, bufferHours, gigId } = req.body;

      if (!date) {
        return res.status(400).json({ error: "Date is required" });
      }

      // Convert date string to Date object
      const dateObj = new Date(date);

      // Check for conflicts
      const result = await checkTimeConflict(
        req.user.id,
        dateObj,
        time || null,
        bufferHours || 2,
        gigId ? parseInt(gigId) : undefined
      );

      // For availability checker, we want to return hasConflict as true if there are ANY conflicts on the same day
      // This is different from the gig creation logic which only blocks exact time conflicts
      const hasAnyConflict = result.hasSameDayConflict || result.hasConflict || result.hasExactTimeConflict;

      // Get all gigs on the same day for display in availability checker
      let allConflictingGigs = result.conflictingGigs;
      if (result.hasSameDayConflict && (!time || bufferHours === 0)) {
        // For availability checker (no time specified), return all gigs on the same day
        const allGigs = await storage.getGigsByUserId(req.user.id);
        const dateOnly = new Date(dateObj);
        dateOnly.setHours(0, 0, 0, 0);

        allConflictingGigs = allGigs.filter(gig => {
          if (gig.status === 'cancelled') return false;
          const gigDateOnly = new Date(gig.date);
          gigDateOnly.setHours(0, 0, 0, 0);
          return gigDateOnly.getTime() === dateOnly.getTime();
        });
      }

      console.log("Conflict check debug:", {
        date: dateObj,
        time,
        userId: req.user.id,
        hasSameDayConflict: result.hasSameDayConflict,
        hasConflict: result.hasConflict,
        hasExactTimeConflict: result.hasExactTimeConflict,
        hasAnyConflict,
        conflictingGigsCount: allConflictingGigs.length,
        conflictingGigTitles: allConflictingGigs.map(g => g.title)
      });

      res.json({
        ...result,
        hasConflict: hasAnyConflict,
        conflictingGigs: allConflictingGigs
      });
    } catch (error) {
      console.error("Error checking time conflicts:", error);
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/gigs", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const validatedData = insertGigSchema.parse(req.body);

      // Check subscription tier gig limit
      const userGigs = await storage.getGigsByUserId(req.user.id);
      if (!canCreateGig(req.user, userGigs.length)) {
        const tier = getUserTier(req.user);
        const limit = TIER_LIMITS[tier].maxGigs;
        return res.status(403).json({
          error: "Gig limit reached",
          message: `You've reached the maximum of ${limit} gigs for your ${tier} plan. Upgrade to JamJar Pro for unlimited gigs.`,
          limit,
          currentCount: userGigs.length,
          tier
        });
      }

      // Check for exact time conflicts before saving
      if (validatedData.date) {
        const dateObj = new Date(validatedData.date);
        const timeValue = validatedData.time || null;

        const conflicts = await checkTimeConflict(
          req.user.id,
          dateObj,
          timeValue,
          2
        );

        // Block creation if there's an exact time conflict
        if (conflicts.hasExactTimeConflict) {
          console.log("Exact time conflict detected, sending 409 response with:", {
            hasExactTimeConflict: true,
            conflictingGigs: conflicts.conflictingGigs
          });

          return res.status(409).json({ 
            error: "Booking conflict", 
            message: "You already have a gig booked at this exact date and time.",
            conflicts: {
              hasConflict: true,
              hasExactTimeConflict: true,
              hasSameDayConflict: true,
              conflictingGigs: conflicts.conflictingGigs
            }
          });
        }
      }

      // No conflicts, proceed with creating the gig
      const gig = await storage.createGig({ ...validatedData, userId: req.user.id });

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "gig",
        entityId: gig.id,
        details: `Created gig: ${gig.title}`
      });

      res.status(201).json(gig);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });



  // File upload endpoint for gig invoices
  app.post("/api/gigs/:id/invoice", upload.single('invoice'), async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);

      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid gig ID" });

      const gig = await storage.getGigById(id);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Get the file path relative to uploads directory
      const filePath = `/uploads/invoices/${path.basename(req.file.path)}`;

      // If there's an existing invoice, delete it
      if (gig.invoice) {
        try {
          const oldFilePath = path.join(process.cwd(), gig.invoice.replace(/^\//, ''));
          if (fs.existsSync(oldFilePath)) {
            fs.unlinkSync(oldFilePath);
          }
        } catch (err) {
          console.error('Error deleting old invoice file:', err);
          // Continue with the upload even if deletion fails
        }
      }

      // Update the gig with the invoice path
      const updatedGig = await storage.updateGig(id, { invoice: filePath });

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "gig",
        entityId: id,
        details: `Added invoice to gig: ${gig.title}`
      });

      res.json(updatedGig);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete invoice endpoint
  app.delete("/api/gigs/:id/invoice", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);

      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid gig ID" });

      const gig = await storage.getGigById(id);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      if (!gig.invoice) {
        return res.status(404).json({ error: "No invoice found for this gig" });
      }

      // Delete the file
      try {
        const filePath = path.join(process.cwd(), gig.invoice.replace(/^\//, ''));
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (err) {
        console.error('Error deleting invoice file:', err);
        // Continue with the database update even if file deletion fails
      }

      // Update the gig to remove invoice reference
      const updatedGig = await storage.updateGig(id, { invoice: null });

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "gig",
        entityId: id,
        details: `Removed invoice from gig: ${gig.title}`
      });

      res.json(updatedGig);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/gigs/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid gig ID" });

    const gig = await storage.getGigById(id);
    if (!gig) return res.status(404).json({ error: "Gig not found" });
    if (gig.userId !== req.user.id) return res.sendStatus(403);

    try {
      const validatedData = insertGigSchema.parse(req.body);

      // Check for exact time conflicts before updating
      if (validatedData.date) {
        const dateObj = new Date(validatedData.date);
        const timeValue = validatedData.time || null;

        const conflicts = await checkTimeConflict(
          req.user.id,
          dateObj,
          timeValue,
          2,
          id // Exclude the current gig from conflict check
        );

        // Block update if there's an exact time conflict
        if (conflicts.hasExactTimeConflict) {
          return res.status(409).json({ 
            error: "Booking conflict", 
            message: "You already have another gig booked at this exact date and time.",
            conflicts: {
              hasConflict: true,
              hasExactTimeConflict: true,
              hasSameDayConflict: true,
              conflictingGigs: conflicts.conflictingGigs
            }
          });
        }
      }

      // No conflicts, proceed with updating the gig
      const updatedGig = await storage.updateGig(id, validatedData);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "gig",
        entityId: id,
        details: `Updated gig: ${updatedGig.title}`
      });

      res.json(updatedGig);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  // PATCH endpoint for partial gig updates (like setlistNotes)
  app.patch("/api/gigs/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid gig ID" });

    const gig = await storage.getGigById(id);
    if (!gig) return res.status(404).json({ error: "Gig not found" });
    if (gig.userId !== req.user.id) return res.sendStatus(403);

    try {
      // Allow partial updates without full validation
      const allowedFields = ['setlistNotes', 'notes', 'status', 'paymentStatus'];
      const updates: Record<string, any> = {};
      
      for (const field of allowedFields) {
        if (field in req.body) {
          updates[field] = req.body[field];
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: "No valid fields to update" });
      }

      const updatedGig = await storage.updateGig(id, updates);
      res.json(updatedGig);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  app.delete("/api/gigs/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid gig ID" });

    const gig = await storage.getGigById(id);
    if (!gig) return res.status(404).json({ error: "Gig not found" });
    if (gig.userId !== req.user.id) return res.sendStatus(403);

    await storage.deleteGig(id);

    // Create activity entry
    await storage.createActivity({
      userId: req.user.id,
      action: "deleted",
      entityType: "gig",
      entityId: id,
      details: `Deleted gig: ${gig.title}`
    });

    res.sendStatus(204);
  });

  // Gig Members endpoints
  app.get("/api/gigs/:id/members", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const members = await storage.getGigMembers(gigId);
      res.json(members || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/gigs/:id/members", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const member = await storage.addGigMember(gigId, req.body);
      res.json(member);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/gigs/:id/members/:memberId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    const memberId = parseInt(req.params.memberId);
    if (isNaN(gigId) || isNaN(memberId)) return res.status(400).json({ error: "Invalid ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const member = await storage.updateGigMember(memberId, req.body);
      res.json(member);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/gigs/:id/members/:memberId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    const memberId = parseInt(req.params.memberId);
    if (isNaN(gigId) || isNaN(memberId)) return res.status(400).json({ error: "Invalid ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      await storage.deleteGigMember(memberId);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Gig Gear endpoints
  app.get("/api/gigs/:id/gear", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const gear = await storage.getGigGear(gigId);
      res.json(gear || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/gigs/:id/gear", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const gearItem = await storage.addGigGear(gigId, req.body);
      res.json(gearItem);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/gigs/:id/gear/:gearId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    const gearId = parseInt(req.params.gearId);
    if (isNaN(gigId) || isNaN(gearId)) return res.status(400).json({ error: "Invalid ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const gearItem = await storage.updateGigGear(gearId, req.body);
      res.json(gearItem);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/gigs/:id/gear", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const gearItems = await storage.getGigGear(gigId);
      res.json(gearItems || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/gigs/:id/gear/:gearId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    const gearId = parseInt(req.params.gearId);
    if (isNaN(gigId) || isNaN(gearId)) return res.status(400).json({ error: "Invalid ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      await storage.deleteGigGear(gearId);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Gig Playlist endpoints
  app.get("/api/gigs/:id/playlist", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const playlist = await storage.getGigPlaylist(gigId);
      res.json(playlist || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/gigs/:id/playlist", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const playlistItem = await storage.addGigPlaylistItem(gigId, req.body);
      res.json(playlistItem);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/gigs/:id/playlist/:playlistId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    const playlistId = parseInt(req.params.playlistId);
    if (isNaN(gigId) || isNaN(playlistId)) return res.status(400).json({ error: "Invalid ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const playlistItem = await storage.updateGigPlaylistItem(playlistId, req.body);
      res.json(playlistItem);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/gigs/:id/playlist/:playlistId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    const playlistId = parseInt(req.params.playlistId);
    if (isNaN(gigId) || isNaN(playlistId)) return res.status(400).json({ error: "Invalid ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      await storage.deleteGigPlaylistItem(playlistId);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Setlist file upload storage
  const setlistStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      const uploadDir = path.join(process.cwd(), 'uploads/setlist');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    }
  });

  const setlistFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedFileTypes = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.doc', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedFileTypes.includes(ext)) {
      return cb(null, true);
    }
    cb(new Error(`File type ${ext} is not allowed. Please upload PDF, images, or documents.`));
  };

  const setlistUpload = multer({ 
    storage: setlistStorage,
    fileFilter: setlistFileFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB max
  });

  // Setlist file upload endpoint
  app.post("/api/gigs/:id/setlist-files", setlistUpload.single('file'), async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const fileUrl = `/uploads/setlist/${req.file.filename}`;
      const fileTitle = req.body.title || req.file.originalname;
      
      res.json({ 
        url: fileUrl, 
        title: fileTitle,
        originalName: req.file.originalname,
        size: req.file.size
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Serve setlist uploads
  app.use('/uploads/setlist', express.static(path.join(process.cwd(), 'uploads/setlist')));

  // Gig Messages endpoints
  app.get("/api/gigs/:id/messages", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const messages = await storage.getGigMessages(gigId);
      res.json(messages || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/gigs/:id/messages", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const message = await storage.addGigMessage(gigId, req.body);
      res.json(message);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/gigs/:id/messages/:messageId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const gigId = parseInt(req.params.id);
    const messageId = parseInt(req.params.messageId);
    if (isNaN(gigId) || isNaN(messageId)) return res.status(400).json({ error: "Invalid ID" });

    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      await storage.deleteGigMessage(messageId);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Expenses endpoints
  app.get("/api/expenses", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const expenses = await storage.getExpensesByUserId(req.user.id);
      res.json(expenses || []);
    } catch (error: any) {
      console.error('Error fetching expenses:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/expenses", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const validatedData = insertExpenseSchema.parse(req.body);

      // If gigId is provided, ensure it belongs to the user
      if (validatedData.gigId) {
        const gig = await storage.getGigById(validatedData.gigId);
        if (!gig || gig.userId !== req.user.id) {
          return res.status(403).json({ error: "Unauthorized access to this gig" });
        }
      }

      const expense = await storage.createExpense({ ...validatedData, userId: req.user.id });

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "expense",
        entityId: expense.id,
        details: `Added expense: ${expense.title} ($${expense.amount})`
      });

      res.status(201).json(expense);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  app.get("/api/expenses/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

    const expense = await storage.getExpenseById(id);
    if (!expense) return res.status(404).json({ error: "Expense not found" });
    if (expense.userId !== req.user.id) return res.sendStatus(403);

    res.json(expense);
  });

  // Create receipts folder for storage
  const receiptStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      const uploadDir = path.join(process.cwd(), 'uploads/receipts');
      // Ensure the directory exists
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
      // Create a unique filename with original extension
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const ext = path.extname(file.originalname);
      cb(null, uniqueSuffix + ext);
    }
  });

  // File filter to allow receipt files (PDF and images)
  const receiptFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedFileTypes = ['.pdf', '.jpg', '.jpeg', '.png', '.gif'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedFileTypes.includes(ext)) {
      return cb(null, true);
    }

    cb(new Error('Only PDF and image files are allowed'));
  };

  const receiptUpload = multer({ 
    storage: receiptStorage,
    fileFilter: receiptFileFilter,
    limits: {
      fileSize: 10 * 1024 * 1024 // 10MB max file size
    }
  });

  // Create a helper function to list all receipts for an expense
  const listReceiptsForExpense = async (expenseId: number): Promise<string[]> => {
    try {
      // Ensure the upload directory exists
      const receiptDir = path.join(process.cwd(), 'uploads/receipts');
      if (!fs.existsSync(receiptDir)) {
        fs.mkdirSync(receiptDir, { recursive: true });
        return [];
      }

      // Get all files in the receipts directory
      const allFiles = fs.readdirSync(receiptDir);

      // Create a pattern to match expense ID in filenames
      // Format: expense_123_timestamp.ext
      const expensePrefix = `expense_${expenseId}_`;

      // Filter files that belong to this expense
      const expenseFiles = allFiles.filter(file => file.startsWith(expensePrefix));

      // Return full paths to the matched files
      return expenseFiles.map(file => `/uploads/receipts/${file}`);
    } catch (err) {
      console.error('Error listing receipts:', err);
      return [];
    }
  };

  // API endpoint to get all receipts for an expense
  app.get("/api/expenses/:id/receipts", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);

      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

      const expense = await storage.getExpenseById(id);
      if (!expense) return res.status(404).json({ error: "Expense not found" });
      if (expense.userId !== req.user.id) return res.sendStatus(403);

      // Get all files for this expense
      const receipts = await listReceiptsForExpense(id);

      // Add the main receipt if it exists and isn't already in the list
      if (expense.receipt && !receipts.includes(expense.receipt)) {
        receipts.push(expense.receipt);
      }

      res.json({ receipts });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // File upload endpoint for expense receipts - enhanced for multiple receipt support
  app.post("/api/expenses/:id/receipt", receiptUpload.single('receipt'), async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);

      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

      const expense = await storage.getExpenseById(id);
      if (!expense) return res.status(404).json({ error: "Expense not found" });
      if (expense.userId !== req.user.id) return res.sendStatus(403);

      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Create a unique filename that includes the expense ID
      const originalFilename = path.basename(req.file.path);
      const newFilename = `expense_${id}_${Date.now()}${path.extname(originalFilename)}`;
      const newFilePath = path.join(path.dirname(req.file.path), newFilename);

      // Rename the file to include expense ID
      fs.renameSync(req.file.path, newFilePath);

      // Get the file path relative to uploads directory
      const filePath = `/uploads/receipts/${newFilename}`;

      // Only update the main receipt field if it's empty
      // This ensures we don't lose the reference to the main receipt
      let updatedExpense = expense;
      if (!expense.receipt) {
        updatedExpense = await storage.updateExpense(id, { receipt: filePath });
      }

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "expense",
        entityId: id,
        details: `Added receipt to expense: ${expense.title}`
      });

      // Get all receipts for this expense
      const receipts = await listReceiptsForExpense(id);

      // Add the main receipt if it exists and isn't already in the list
      if (updatedExpense.receipt && !receipts.includes(updatedExpense.receipt)) {
        receipts.push(updatedExpense.receipt);
      }

      res.json({
        ...updatedExpense,
        receipts // Include all receipts in the response
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete receipt endpoint (legacy - maintains backward compatibility)
  app.delete("/api/expenses/:id/receipt", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);

      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

      const expense = await storage.getExpenseById(id);
      if (!expense) return res.status(404).json({ error: "Expense not found" });
      if (expense.userId !== req.user.id) return res.sendStatus(403);

      if (!expense.receipt) {
        return res.status(404).json({ error: "No receipt found for this expense" });
      }

      // Delete the file
      try {
        const filePath = path.join(process.cwd(), expense.receipt.replace(/^\//, ''));
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (err) {
        console.error('Error deleting receipt file:', err);
        // Continue with the database update even if file deletion fails
      }

      // Update the expense to remove receipt reference
      const updatedExpense = await storage.updateExpense(id, { receipt: null });

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "expense",
        entityId: id,
        details: `Removed receipt from expense: ${expense.title}`
      });

      res.json(updatedExpense);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete receipt by filename endpoint (for multiple receipts support)
  app.delete("/api/expenses/:id/receipt/:filename", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);

      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

      const filename = req.params.filename;
      if (!filename) return res.status(400).json({ error: "Filename is required" });

      const expense = await storage.getExpenseById(id);
      if (!expense) return res.status(404).json({ error: "Expense not found" });
      if (expense.userId !== req.user.id) return res.sendStatus(403);

      // Create the full path to the file in the receipts directory
      const receiptBasePath = path.join(process.cwd(), 'uploads/receipts');
      const filePath = path.join(receiptBasePath, filename);

      // Check if the file exists and delete it
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`Deleted receipt file: ${filePath}`);
        } else {
          console.log(`Receipt file not found: ${filePath}`);
        }
      } catch (err) {
        console.error('Error deleting receipt file:', err);
        return res.status(500).json({ error: "Failed to delete receipt file" });
      }

      // For multiple receipts, we would need a way to track all receipt paths
      // For now, we'll update the receipt only if it matches the current one
      if (expense.receipt && expense.receipt.includes(filename)) {
        const updatedExpense = await storage.updateExpense(id, { receipt: null });

        // Create activity entry
        await storage.createActivity({
          userId: req.user.id,
          action: "updated",
          entityType: "expense",
          entityId: id,
          details: `Removed receipt from expense: ${expense.title}`
        });

        res.json(updatedExpense);
      } else {
        // Return success even if the receipt wasn't in the database
        // This handles the case of multiple receipts where only one is tracked in DB
        res.json({ success: true, message: "Receipt file deleted" });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/expenses/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

    const expense = await storage.getExpenseById(id);
    if (!expense) return res.status(404).json({ error: "Expense not found" });
    if (expense.userId !== req.user.id) return res.sendStatus(403);

    try {
      const validatedData = insertExpenseSchema.parse(req.body);

      // If gigId is provided, ensure it belongs to the user
      if (validatedData.gigId) {
        const gig = await storage.getGigById(validatedData.gigId);
        if (!gig || gig.userId !== req.user.id) {
          return res.status(403).json({ error: "Unauthorized access to this gig" });
        }
      }

      const updatedExpense = await storage.updateExpense(id, validatedData);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "expense",
        entityId: id,
        details: `Updated expense: ${updatedExpense.title}`
      });

      res.json(updatedExpense);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

    const expense = await storage.getExpenseById(id);
    if (!expense) return res.status(404).json({ error: "Expense not found" });
    if (expense.userId !== req.user.id) return res.sendStatus(403);

    await storage.deleteExpense(id);

    // Create activity entry
    await storage.createActivity({
      userId: req.user.id,
      action: "deleted",
      entityType: "expense",
      entityId: id,
      details: `Deleted expense: ${expense.title}`
    });

    res.sendStatus(204);
  });

  // Activities endpoints
  app.get("/api/activities", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const userActivities = await storage.getActivitiesByUserId(req.user.id);
    res.json(userActivities);
  });

  // Statistics endpoints
  app.get("/api/stats", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const userId = req.user.id;
    const gigCount = await storage.getGigCount(userId);
    const totalIncome = await storage.getTotalIncome(userId);
    const totalExpenses = await storage.getTotalExpenses(userId);
    const pendingPayments = await storage.getPendingPayments(userId);
    
    // Get upcoming gigs (future gigs)
    const allGigs = await storage.getGigsByUserId(userId);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const pendingGigs = allGigs.filter(gig => {
      const gigDate = new Date(gig.date);
      gigDate.setHours(0, 0, 0, 0);
      return gigDate >= now;
    }).length;

    res.json({
      gigCount,
      pendingGigs,
      totalIncome,
      totalExpenses,
      pendingPayments
    });
  });

  // Dashboard-specific endpoints
  app.get("/api/dashboard/stats", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const userId = req.user.id;

    try {
      // Get current date for monthly calculations
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      // Get all gigs and expenses for the user
      const allGigs = await storage.getGigsByUserId(userId);
      const allExpenses = await storage.getExpensesByUserId(userId);

      // Calculate monthly income and expenses
      const monthlyIncome = allGigs
        .filter(gig => {
          const gigDate = new Date(gig.date);
          return gigDate.getMonth() === currentMonth && 
                 gigDate.getFullYear() === currentYear &&
                 gig.status === 'confirmed';
        })
        .reduce((sum, gig) => sum + Number(gig.amount || 0), 0);

      const monthlyExpenses = allExpenses
        .filter(expense => {
          const expenseDate = new Date(expense.date);
          return expenseDate.getMonth() === currentMonth && 
                 expenseDate.getFullYear() === currentYear;
        })
        .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

      // Calculate upcoming gigs (future gigs)
      const upcomingGigs = allGigs.filter(gig => {
        const gigDate = new Date(gig.date);
        return gigDate >= now;
      });      // Calculate pending payments (confirmed gigs with no payment status)
      const pendingPayments = allGigs
        .filter(gig => 
          gig.status === 'confirmed' && 
          (!gig.paymentStatus || gig.paymentStatus === 'not_paid')
        )
        .reduce((sum, gig) => sum + Number(gig.amount || 0), 0);

      res.json({
        monthlyIncome,
        monthlyExpenses,
        upcomingGigsCount: upcomingGigs.length,
        pendingPayments,
        totalIncome: allGigs.reduce((sum, gig) => sum + Number(gig.amount || 0), 0),
        totalExpenses: allExpenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0)
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
  });

  // Tax endpoints
  
  // Get available tax years for the user
  app.get("/api/taxes/years", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const currentTaxYear = getCurrentTaxYear();
      const allTaxYears = getAllTaxYears();
      
      res.json({
        currentTaxYear,
        availableTaxYears: allTaxYears
      });
    } catch (error: any) {
      console.error('Error fetching tax years:', error);
      res.status(500).json({ error: 'Failed to fetch tax years' });
    }
  });
  
  app.get("/api/taxes/summary", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const userId = req.user.id;
    // Accept UK tax year format (e.g., "2024-25") or fall back to current tax year
    const taxYear = (req.query.taxYear as string) || getCurrentTaxYear();
    const dateRange = getTaxYearDateRange(taxYear);
    
    if (!dateRange) {
      return res.status(400).json({ error: 'Invalid tax year format. Use format like "2024-25"' });
    }

    try {
      const allGigs = await storage.getGigsByUserId(userId);
      const allExpenses = await storage.getExpensesByUserId(userId);
      const allInvoices = await storage.getInvoicesByUserId(userId);

      // Filter by UK tax year date range (April 6 - April 5)
      const yearlyIncome = [
        ...allGigs.filter(gig => {
          const gigDate = new Date(gig.date);
          return gigDate >= dateRange.start && gigDate <= dateRange.end && gig.amount;
        }).map(gig => Number(gig.amount || 0)),
        ...allInvoices.filter(invoice => {
          const invoiceDate = new Date(invoice.issueDate);
          return invoiceDate >= dateRange.start && invoiceDate <= dateRange.end && invoice.status === 'paid';
        }).map(invoice => Number(invoice.amount || 0))
      ].reduce((sum, amount) => sum + amount, 0);

      const taxYearExpenses = allExpenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate >= dateRange.start && expenseDate <= dateRange.end && expense.taxDeductible !== false;
      });

      const deductibleExpenses = taxYearExpenses
        .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

      const expensesByCategory = taxYearExpenses
        .reduce((acc, expense) => {
          const category = expense.category || 'other';
          acc[category] = (acc[category] || 0) + Number(expense.amount || 0);
          return acc;
        }, {} as Record<string, number>);

      // Calculate proper UK tax using tax bands
      const taxBreakdown = calculateUKTax(yearlyIncome, deductibleExpenses, taxYear);
      const taxConfig = getTaxYearConfig(taxYear);

      res.json({
        taxYear,
        taxYearStart: dateRange.start.toISOString().split('T')[0],
        taxYearEnd: dateRange.end.toISOString().split('T')[0],
        totalIncome: yearlyIncome,
        deductibleExpenses,
        netIncome: taxBreakdown.netIncome,
        expensesByCategory,
        expenseCount: taxYearExpenses.length,
        
        // UK Tax breakdown
        personalAllowance: taxBreakdown.personalAllowance,
        personalAllowanceUsed: taxBreakdown.personalAllowanceUsed,
        taxableIncome: taxBreakdown.taxableIncome,
        
        // Income tax by band
        basicRateAmount: taxBreakdown.basicRateAmount,
        basicRateTax: taxBreakdown.basicRateTax,
        higherRateAmount: taxBreakdown.higherRateAmount,
        higherRateTax: taxBreakdown.higherRateTax,
        additionalRateAmount: taxBreakdown.additionalRateAmount,
        additionalRateTax: taxBreakdown.additionalRateTax,
        totalIncomeTax: taxBreakdown.totalIncomeTax,
        
        // National Insurance
        class2NI: taxBreakdown.class2NI,
        class4NI: taxBreakdown.class4NI,
        totalNI: taxBreakdown.totalNI,
        
        // Totals
        totalTaxLiability: taxBreakdown.totalTaxLiability,
        effectiveTaxRate: taxBreakdown.effectiveTaxRate,
        takeHomePay: taxBreakdown.takeHomePay,
        quarterlyPayment: taxBreakdown.quarterlyPayment,
        
        // Tax rates for display
        taxRates: taxConfig ? {
          basicRate: taxConfig.basicRate * 100,
          higherRate: taxConfig.higherRate * 100,
          additionalRate: taxConfig.additionalRate * 100,
          niMainRate: taxConfig.niMainRate * 100,
          niAdditionalRate: taxConfig.niAdditionalRate * 100
        } : null
      });
    } catch (error: any) {
      console.error('Error fetching tax summary:', error);
      res.status(500).json({ error: 'Failed to fetch tax summary' });
    }
  });

  app.get("/api/taxes/quarterly-estimate", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const userId = req.user.id;
    const taxYear = (req.query.taxYear as string) || getCurrentTaxYear();
    const dateRange = getTaxYearDateRange(taxYear);
    
    if (!dateRange) {
      return res.status(400).json({ error: 'Invalid tax year format' });
    }

    try {
      const allGigs = await storage.getGigsByUserId(userId);
      const allExpenses = await storage.getExpensesByUserId(userId);
      const now = new Date();

      // Calculate year-to-date figures within the tax year
      const effectiveEndDate = now < dateRange.end ? now : dateRange.end;
      
      const yearToDateIncome = allGigs
        .filter(gig => {
          const gigDate = new Date(gig.date);
          return gigDate >= dateRange.start && gigDate <= effectiveEndDate && gig.amount;
        })
        .reduce((sum, gig) => sum + Number(gig.amount || 0), 0);

      const yearToDateExpenses = allExpenses
        .filter(expense => {
          const expenseDate = new Date(expense.date);
          return expenseDate >= dateRange.start && expenseDate <= effectiveEndDate && expense.taxDeductible !== false;
        })
        .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

      // Project annual tax using UK tax bands
      const projection = projectAnnualTax(yearToDateIncome, yearToDateExpenses, taxYear, now);
      const taxConfig = getTaxYearConfig(taxYear);

      res.json({
        taxYear,
        yearToDateIncome,
        yearToDateExpenses,
        netIncome: yearToDateIncome - yearToDateExpenses,
        
        // Projected annual figures
        projectedAnnualIncome: projection.projectedAnnualIncome,
        projectedAnnualExpenses: projection.projectedAnnualExpenses,
        projectedNetIncome: projection.netIncome,
        
        // Tax breakdown (projected)
        personalAllowance: projection.personalAllowance,
        taxableIncome: projection.taxableIncome,
        
        // Income tax breakdown
        basicRateTax: projection.basicRateTax,
        higherRateTax: projection.higherRateTax,
        additionalRateTax: projection.additionalRateTax,
        totalIncomeTax: projection.totalIncomeTax,
        
        // National Insurance
        class2NI: projection.class2NI,
        class4NI: projection.class4NI,
        totalNI: projection.totalNI,
        
        // Totals
        estimatedAnnualTax: projection.totalTaxLiability,
        estimatedQuarterlyTax: projection.quarterlyPayment,
        effectiveTaxRate: projection.effectiveTaxRate,
        takeHomePay: projection.takeHomePay,
        
        // Progress through tax year
        daysElapsed: projection.daysElapsed,
        daysInYear: projection.daysInYear,
        yearProgress: Math.round((projection.daysElapsed / projection.daysInYear) * 100),
        
        // Tax rates for display
        taxRates: taxConfig ? {
          basicRate: taxConfig.basicRate * 100,
          higherRate: taxConfig.higherRate * 100,
          niMainRate: taxConfig.niMainRate * 100
        } : null
      });
    } catch (error: any) {
      console.error('Error calculating quarterly estimate:', error);
      res.status(500).json({ error: 'Failed to calculate quarterly estimate' });
    }
  });

  app.put("/api/expenses/:id/tax-deductible", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

    try {
      const expense = await storage.getExpenseById(id);
      if (!expense) return res.status(404).json({ error: "Expense not found" });
      if (expense.userId !== req.user.id) return res.sendStatus(403);

      const { taxDeductible } = req.body;
      const updatedExpense = await storage.updateExpense(id, { taxDeductible });

      res.json(updatedExpense);
    } catch (error: any) {
      console.error('Error updating expense tax status:', error);
      res.status(500).json({ error: 'Failed to update expense' });
    }
  });

  app.get("/api/dashboard/financial", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const userId = req.user.id;
    const period = req.query.period as string || "quarter";

    try {
      // Get all gigs and expenses for the user
      const allGigs = await storage.getGigsByUserId(userId);
      const allExpenses = await storage.getExpensesByUserId(userId);

      // Calculate periods based on request
      const now = new Date();
      let periods = [];

      if (period === "month") {
        // Last 6 months
        for (let i = 5; i >= 0; i--) {
          const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
          periods.push({
            name: date.toLocaleDateString('en-US', { month: 'short' }),
            month: date.getMonth(),
            year: date.getFullYear()
          });
        }
      } else if (period === "quarter") {
        // Last 4 quarters
        for (let i = 3; i >= 0; i--) {
          const quarterStart = new Date(now.getFullYear(), now.getMonth() - (i * 3), 1);
          periods.push({
            name: `Q${Math.floor(quarterStart.getMonth() / 3) + 1}`,
            month: quarterStart.getMonth(),
            year: quarterStart.getFullYear()
          });
        }
      } else {
        // Last 3 years
        for (let i = 2; i >= 0; i--) {
          const year = now.getFullYear() - i;
          periods.push({
            name: year.toString(),
            month: 0,
            year: year
          });
        }
      }

      // Calculate data for each period
      const labels = periods.map(p => p.name);
      const income = periods.map(p => {
        return allGigs
          .filter(gig => {
            const gigDate = new Date(gig.date);
            if (period === "year") {
              return gigDate.getFullYear() === p.year;
            } else if (period === "quarter") {
              const quarterStart = Math.floor(p.month / 3) * 3;
              return gigDate.getFullYear() === p.year && 
                     gigDate.getMonth() >= quarterStart && 
                     gigDate.getMonth() < quarterStart + 3;
            } else {
              return gigDate.getFullYear() === p.year && 
                     gigDate.getMonth() === p.month;
            }
          })
          .reduce((sum, gig) => sum + Number(gig.amount || 0), 0);
      });

      const expenses = periods.map(p => {
        return allExpenses
          .filter(expense => {
            const expenseDate = new Date(expense.date);
            if (period === "year") {
              return expenseDate.getFullYear() === p.year;
            } else if (period === "quarter") {
              const quarterStart = Math.floor(p.month / 3) * 3;
              return expenseDate.getFullYear() === p.year && 
                     expenseDate.getMonth() >= quarterStart && 
                     expenseDate.getMonth() < quarterStart + 3;
            } else {
              return expenseDate.getFullYear() === p.year && 
                     expenseDate.getMonth() === p.month;
            }
          })
          .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
      });

      const profit = income.map((inc, idx) => inc - expenses[idx]);

      res.json({
        labels,
        income,
        expenses,
        profit,
        period
      });
    } catch (error) {
      console.error('Error fetching financial data:', error);
      res.status(500).json({ error: 'Failed to fetch financial data' });
    }
  });

  app.get("/api/dashboard/expense-categories", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const userId = req.user.id;
    const expenses = await storage.getExpensesByUserId(userId);

    // Group expenses by category
    const categoryMap = new Map();
    expenses.forEach(expense => {
      const category = expense.category || "Other";
      const current = categoryMap.get(category) || { name: category, value: 0, count: 0 };
      current.value += Number(expense.amount || 0);
      current.count += 1;
      categoryMap.set(category, current);
    });

    const categories = Array.from(categoryMap.values());

    res.json(categories);
  });

  // Stripe Subscription Integration
  if (stripe) {
    app.post('/api/create-subscription', async (req, res) => {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const user = req.user;

      if (user.stripeSubscriptionId) {
        try {
          const subscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);

          const invoice = subscription.latest_invoice as any;
        res.send({
            subscriptionId: subscription.id,
            clientSecret: invoice?.payment_intent?.client_secret,
          });
        } catch (error: any) {
          return res.status(400).json({ error: { message: error?.message || "Error retrieving subscription" } });
        }
        return;
      }

      if (!user.email) {
        return res.status(400).json({ error: { message: 'No user email on file' } });
      }

      try {
        // Create Stripe customer
        const customer = await stripe.customers.create({
          email: user.email,
          name: user.fullName || user.username,
        });

        await storage.updateStripeCustomerId(user.id, customer.id);

        // Create subscription with 14-day trial
        const subscription = await stripe.subscriptions.create({
          customer: customer.id,
          items: [{
            price: process.env.STRIPE_PRICE_ID || 'price_1OuvA6AX1FpLIWwXqNvgyCfm', // Use a default price if not set
          }],
          payment_behavior: 'default_incomplete',
          expand: ['latest_invoice.payment_intent'],
          trial_period_days: 14,
        });

        await storage.updateUserStripeInfo(user.id, {
          stripeCustomerId: customer.id,
          stripeSubscriptionId: subscription.id,
          subscriptionStatus: 'free_trial',
          subscriptionEndDate: subscription.trial_end ? new Date(subscription.trial_end * 1000) : new Date()
        });

        const invoice = subscription.latest_invoice as any;
        res.send({
          subscriptionId: subscription.id,
          clientSecret: invoice?.payment_intent?.client_secret,
        });
      } catch (error: any) {
        return res.status(400).json({ error: { message: error?.message || "Error creating subscription" } });
      }
    });

    app.post('/api/cancel-subscription', async (req, res) => {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const user = req.user;

      if (!user.stripeSubscriptionId) {
        return res.status(400).json({ error: { message: 'No active subscription found' } });
      }

      try {
        const subscription = await (stripe.subscriptions.cancel as any)(user.stripeSubscriptionId);

        await storage.updateUserStripeInfo(user.id, {
          subscriptionStatus: 'cancelled',
          subscriptionEndDate: new Date(subscription.current_period_end * 1000)
        });

        res.json({ success: true, message: 'Subscription cancelled' });
      } catch (error: any) {
        return res.status(400).json({ error: { message: error?.message || "Error cancelling subscription" } });
      }
    });
  }

  // New Stripe Checkout Endpoints
  app.post('/api/stripe/create-checkout-session', createCheckoutSession);
  app.post('/api/stripe/create-portal-session', createCustomerPortalSession);
  
  // Public Invoice Payment Endpoints (no auth required)
  app.get('/api/public/invoice/:token', getInvoiceByToken);
  app.post('/api/public/invoice/:token/checkout', createInvoicePaymentSession);
  app.post('/api/public/invoice/:token/verify', verifyInvoicePayment);
  
  // Generate payment link for an invoice (requires auth)
  app.post('/api/invoices/:id/generate-payment-link', async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const invoiceId = parseInt(req.params.id);
    
    try {
      const invoice = await storage.getInvoiceById(invoiceId);
      
      if (!invoice) {
        return res.status(404).json({ error: 'Invoice not found' });
      }
      
      if (invoice.userId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to access this invoice' });
      }
      
      if (invoice.status === 'paid') {
        return res.status(400).json({ error: 'Invoice has already been paid' });
      }
      
      const token = await storage.generatePaymentToken(invoiceId);
      
      const baseUrl = process.env.REPL_SLUG 
        ? `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}` 
        : 'http://localhost:5000';
      
      const paymentLink = `${baseUrl}/pay/${token}`;
      
      res.json({ paymentLink, token });
    } catch (error: any) {
      console.error('Error generating payment link:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Calendar Sync Endpoints - iCal Integration
  app.get("/api/calendar/export", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      // Generate iCal content from user's gigs
      const icalContent = await generateICalFromGigs(req.user.id);

      // Set headers for file download
      res.setHeader('Content-Type', 'text/calendar');
      res.setHeader('Content-Disposition', 'attachment; filename="jamjar-gigs.ics"');

      // Send the calendar data
      res.send(icalContent);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "exported",
        entityType: "calendar",
        entityId: null,
        details: "Exported gigs to iCal format"
      });
    } catch (error: any) {
      console.error("Error exporting calendar:", error);
      res.status(500).json({ error: error.message || "Failed to export calendar" });
    }
  });

  // Export a single gig to iCal format
  app.get("/api/gigs/:id/export-calendar", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const gigId = parseInt(req.params.id);
      const gig = await storage.getGigById(gigId);
      
      if (!gig) {
        return res.status(404).json({ error: "Gig not found" });
      }
      
      if (gig.userId !== req.user.id) {
        return res.status(403).json({ error: "Not authorized to export this gig" });
      }

      // Generate iCal content for this single gig
      const icalContent = generateICalForSingleGig(gig);

      // Set headers for file download
      const safeTitle = gig.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
      res.setHeader('Content-Type', 'text/calendar');
      res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}.ics"`);

      // Send the calendar data
      res.send(icalContent);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "exported",
        entityType: "gig",
        entityId: gigId,
        details: `Exported gig "${gig.title}" to calendar`
      });
    } catch (error: any) {
      console.error("Error exporting gig to calendar:", error);
      res.status(500).json({ error: error.message || "Failed to export gig to calendar" });
    }
  });

  // Endpoint to temporarily serve iCal file
  app.get("/api/calendar/preview", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      // Generate iCal content from user's gigs
      const icalContent = await generateICalFromGigs(req.user.id);

      // Save to temporary file and get path
      const filePath = saveICalToTempFile(icalContent);

      // Return the path where the file can be accessed
      res.json({ filePath });
    } catch (error: any) {
      console.error("Error creating calendar preview:", error);
      res.status(500).json({ error: error.message || "Failed to create calendar preview" });
    }
  });

  // Setup file upload for iCal imports
  const calendarStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      const uploadDir = path.join(process.cwd(), 'uploads/temp');
      // Ensure the directory exists
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
      // Create a unique filename with original extension
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const ext = path.extname(file.originalname) || '.ics';
      cb(null, 'import_' + uniqueSuffix + ext);
    }
  });

  // File filter to allow only iCal files
  const icalFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedFileTypes = ['.ics', '.ical', '.icalendar'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedFileTypes.includes(ext) || file.mimetype === 'text/calendar') {
      return cb(null, true);
    }

    cb(new Error('Only iCal (.ics) files are allowed'));
  };

  const calendarUpload = multer({ 
    storage: calendarStorage,
    fileFilter: icalFileFilter,
    limits: {
      fileSize: 5 * 1024 * 1024 // 5MB max file size
    }
  });

  // Import calendar endpoint
  app.post("/api/calendar/import", calendarUpload.single('calendar'), async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Read the file content
      const filePath = path.join(process.cwd(), req.file.path);
      const fileContent = fs.readFileSync(filePath, 'utf8');

      // Process the iCal file and create gigs
      const createdGigs = await processICalFile(fileContent, req.user.id);

      // Delete the temporary file
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.error('Error deleting temporary calendar file:', err);
        // Continue even if file deletion fails
      }

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "imported",
        entityType: "calendar",
        entityId: null,
        details: `Imported ${createdGigs.length} gigs from iCal file`
      });

      res.status(201).json({
        success: true,
        message: `Successfully imported ${createdGigs.length} gigs`,
        gigs: createdGigs
      });
    } catch (error: any) {
      console.error("Error importing calendar:", error);
      res.status(500).json({ error: error.message || "Failed to import calendar" });
    }
  });

  // Google Calendar API integration
  app.get("/api/calendar/google/auth", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      console.log("Google Calendar Auth Request - User:", req.user.id);

      // Get the auth URL from Google
      const authUrl = getAuthUrl();
      console.log("Generated Google Auth URL:", authUrl);

      // Return auth URL to client
      res.json({ authUrl });
    } catch (error) {
      console.error("Error getting Google auth URL:", error);
      res.status(500).json({ error: "Failed to generate Google authorization URL" });
    }
  });

  app.get("/api/calendar/google/callback", async (req, res) => {
    const code = req.query.code as string;

    if (!code) {
      return res.status(400).json({ error: "No authorization code provided" });
    }

    try {
      // Exchange auth code for tokens
      const { tokens, userInfo } = await setCredentialsFromCode(code);

      if (!req.isAuthenticated()) {
        // User not authenticated, redirect to login
        return res.redirect('/auth?googleAuth=pending');
      }

      // Save the tokens to the user's profile
      await storage.updateUser(req.user.id, {
        googleCalendarTokens: JSON.stringify(tokens),
        googleCalendarConnected: true
      } as any);

      // Create activity
      await storage.createActivity({
        userId: req.user.id,
        action: "connected",
        entityType: "google_calendar",
        entityId: null,
        details: "Connected Google Calendar"
      });

      // Redirect to the calendar page
      res.redirect('/calendar?connected=true');
    } catch (error: any) {
      console.error("Error in Google callback:", error);

      // Better error handling with specific error types
      let errorCode = 'auth_failed';

      if (error?.message && error.message.includes('invalid_client')) {
        errorCode = 'invalid_client';
        console.error("OAuth client credentials mismatch. Please check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET");
      } else if (error?.message && error.message.includes('invalid_grant')) {
        errorCode = 'invalid_grant';
        console.error("Invalid authorization code or it was already used");
      } else if (error?.message && error.message.includes('redirect_uri_mismatch')) {
        errorCode = 'redirect_uri_mismatch';
        console.error("Redirect URI doesn't match what's configured in Google Cloud Console");
      }

      res.redirect(`/calendar?error=${errorCode}`);
    }
  });

  app.post("/api/calendar/google/disconnect", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      // Update user to remove Google Calendar integration
      await storage.updateUser(req.user.id, {
        googleCalendarTokens: null,
        googleCalendarConnected: false,
        googleCalendarSyncEnabled: false
      } as any);

      // Create activity
      await storage.createActivity({
        userId: req.user.id,
        action: "disconnected",
        entityType: "google_calendar",
        entityId: null,
        details: "Disconnected Google Calendar"
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error disconnecting Google Calendar:", error);
      res.status(500).json({ error: "Failed to disconnect Google Calendar" });
    }
  });

  app.post("/api/calendar/google/export", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const user = req.user;

      if (!user.googleCalendarConnected || !user.googleCalendarTokens) {
        return res.status(400).json({ error: "Google Calendar not connected" });
      }

      // Parse tokens from string
      const tokens = JSON.parse(user.googleCalendarTokens);

      // Verify tokens are valid
      const { valid, tokens: refreshedTokens } = await verifyTokens(tokens);

      if (!valid) {
        return res.status(401).json({ error: "Google Calendar authorization expired" });
      }

      // If tokens were refreshed, update them
      if (refreshedTokens && refreshedTokens !== tokens) {
        await storage.updateUser(user.id, {
          googleCalendarTokens: JSON.stringify(refreshedTokens)
        } as any);
      }

      // Export gigs to Google Calendar
      const result = await exportGigsToGoogleCalendar(user.id, refreshedTokens || tokens);

      // Create activity
      await storage.createActivity({
        userId: user.id,
        action: "exported",
        entityType: "google_calendar",
        entityId: null,
        details: `Exported ${result.exported} gigs to Google Calendar`
      });

      res.json(result);
    } catch (error) {
      console.error("Error exporting to Google Calendar:", error);
      res.status(500).json({ error: "Failed to export gigs to Google Calendar" });
    }
  });

  app.post("/api/calendar/google/import", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const user = req.user;

      if (!user.googleCalendarConnected || !user.googleCalendarTokens) {
        return res.status(400).json({ error: "Google Calendar not connected" });
      }

      // Parse tokens from string
      const tokens = JSON.parse(user.googleCalendarTokens);

      // Verify tokens are valid
      const { valid, tokens: refreshedTokens } = await verifyTokens(tokens);

      if (!valid) {
        return res.status(401).json({ error: "Google Calendar authorization expired" });
      }

      // If tokens were refreshed, update them
      if (refreshedTokens && refreshedTokens !== tokens) {
        await storage.updateUser(user.id, {
          googleCalendarTokens: JSON.stringify(refreshedTokens)
        } as any);
      }

      // Import events from Google Calendar
      const result = await importEventsFromGoogleCalendar(user.id, refreshedTokens || tokens);

      // Create activity
      if (result.imported.length > 0) {
        await storage.createActivity({
          userId: user.id,
          action: "imported",
          entityType: "google_calendar",
          entityId: null,
          details: `Imported ${result.imported.length} events from Google Calendar`
        });
      }

      res.json(result);
    } catch (error) {
      console.error("Error importing from Google Calendar:", error);
      res.status(500).json({ error: "Failed to import events from Google Calendar" });
    }
  });

  app.post("/api/calendar/google/sync/toggle", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const enabled = req.body.enabled === true;

      // Update user settings
      const user = await storage.updateUser(req.user.id, {
        googleCalendarSyncEnabled: enabled
      } as any);

      // Create activity
      await storage.createActivity({
        userId: req.user.id,
        action: enabled ? "enabled" : "disabled",
        entityType: "google_calendar_sync",
        entityId: null,
        details: `${enabled ? 'Enabled' : 'Disabled'} Google Calendar sync`
      });

      // Return updated user
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error toggling Google Calendar sync:", error);
      res.status(500).json({ error: "Failed to update Google Calendar sync settings" });
    }
  });

  // Invoice routes
  app.get("/api/invoices", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const userInvoices = await storage.getInvoicesByUserId(req.user.id);
      res.json(userInvoices);
    } catch (error: any) {
      console.error("Error fetching invoices:", error);
      res.status(500).json({ error: error.message || "Failed to fetch invoices" });
    }
  });

  app.get("/api/invoices/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const invoice = await storage.getInvoiceById(parseInt(req.params.id));
      if (!invoice || invoice.userId !== req.user.id) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      res.json(invoice);
    } catch (error: any) {
      console.error("Error fetching invoice:", error);
      res.status(500).json({ error: error.message || "Failed to fetch invoice" });
    }
  });

  app.post("/api/invoices", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const invoiceData = insertInvoiceSchema.parse(req.body);

      // If this invoice is for a gig, calculate amount from included services
      let finalAmount = Number(invoiceData.amount || 0);
      let invoiceNotes = invoiceData.notes || "";

      if (invoiceData.gigId) {
        try {
          console.log(`[INVOICE] Processing services for gig ID: ${invoiceData.gigId}`);
          // Get gig services that are marked for invoice inclusion
          const gigServices = await storage.getGigServicesByGigId(invoiceData.gigId);
          console.log(`[INVOICE] Found ${gigServices.length} gig services:`, gigServices.map(gs => ({ 
            id: gs.id, serviceId: gs.serviceId, includeInInvoice: gs.includeInInvoice, 
            customRate: gs.customRate, quantity: gs.quantity 
          })));

          const servicesToInclude = gigServices.filter(gs => gs.includeInInvoice);
          console.log(`[INVOICE] Services to include in invoice: ${servicesToInclude.length}`);

          if (servicesToInclude.length > 0) {
            // Calculate total from services
            let servicesTotal = 0;
            const serviceLines = [];

            for (const gigService of servicesToInclude) {
              const service = await storage.getServiceById(gigService.serviceId);
              if (service) {
                const rate = Number(gigService.customRate || service.defaultRate || 0);
                const quantity = Number(gigService.quantity || 1);
                const lineTotal = rate * quantity;
                servicesTotal += lineTotal;

                // Build service description
                const rateType = service.rateType === "per_hour" ? "/hr" : 
                               service.rateType === "per_song" ? "/song" : "";
                const serviceDesc = quantity === 1 
                  ? `${service.name}: £${rate.toFixed(2)}${rateType}`
                  : `${service.name}: £${rate.toFixed(2)}${rateType} × ${quantity} = £${lineTotal.toFixed(2)}`;

                serviceLines.push(serviceDesc);
              }
            }

            // Use services total if it's greater than 0
            if (servicesTotal > 0) {
              finalAmount = servicesTotal;
              console.log(`[INVOICE] Calculated final amount from services: £${finalAmount}`);

              // Add service breakdown to notes
              if (serviceLines.length > 0) {
                const serviceBreakdown = "Service breakdown:\n" + serviceLines.join("\n");
                invoiceNotes = invoiceNotes 
                  ? `${invoiceNotes}\n\n${serviceBreakdown}`
                  : serviceBreakdown;
                console.log(`[INVOICE] Added service breakdown to notes`);
              }
            } else {
              console.log(`[INVOICE] No services total calculated, using original amount: £${finalAmount}`);
            }
          }
        } catch (error) {
          console.error("[INVOICE] Error calculating services for invoice:", error);
          // Continue with original amount if service calculation fails
        }
      } else {
        console.log("[INVOICE] No gig ID provided, skipping services calculation");
      }

      console.log(`[INVOICE] Final invoice data - Amount: £${finalAmount}, Notes length: ${invoiceNotes.length}`);

      const invoice = await storage.createInvoice({
        ...invoiceData,
        amount: finalAmount,
        notes: invoiceNotes,
        userId: req.user.id
      });

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "invoice",
        entityId: invoice.id,
        details: `Created invoice ${invoice.invoiceNumber} for ${invoice.clientName}`
      });

      res.json(invoice);
    } catch (error: any) {
      console.error("Error creating invoice:", error);
      res.status(500).json({ error: error.message || "Failed to create invoice" });
    }
  });

  app.patch("/api/invoices/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const invoiceId = parseInt(req.params.id);
      const existingInvoice = await storage.getInvoiceById(invoiceId);

      if (!existingInvoice || existingInvoice.userId !== req.user.id) {
        return res.status(404).json({ error: "Invoice not found" });
      }

      const updateData = insertInvoiceSchema.partial().parse(req.body);
      const updatedInvoice = await storage.updateInvoice(invoiceId, updateData);

      // Sync payment status with linked gig when invoice status changes
      if (updateData.status && existingInvoice.gigId) {
        let gigPaymentStatus: string | null = null;
        
        if (updateData.status === 'paid') {
          gigPaymentStatus = 'paid';
        } else if (updateData.status === 'partial') {
          gigPaymentStatus = 'partial';
        } else if (updateData.status === 'sent' || updateData.status === 'overdue') {
          gigPaymentStatus = 'invoiced';
        } else if (updateData.status === 'draft') {
          gigPaymentStatus = 'pending';
        }

        if (gigPaymentStatus) {
          await storage.updateGig(existingInvoice.gigId, { paymentStatus: gigPaymentStatus });
          console.log(`[INVOICE] Synced gig ${existingInvoice.gigId} payment status to '${gigPaymentStatus}' based on invoice status '${updateData.status}'`);
        }
      }

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "invoice",
        entityId: invoiceId,
        details: `Updated invoice ${updatedInvoice.invoiceNumber}`
      });

      res.json(updatedInvoice);
    } catch (error: any) {
      console.error("Error updating invoice:", error);
      res.status(500).json({ error: error.message || "Failed to update invoice" });
    }
  });

  app.delete("/api/invoices/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const invoiceId = parseInt(req.params.id);
      const existingInvoice = await storage.getInvoiceById(invoiceId);

      if (!existingInvoice || existingInvoice.userId !== req.user.id) {
        return res.status(404).json({ error: "Invoice not found" });
      }

      await storage.deleteInvoice(invoiceId);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "deleted",
        entityType: "invoice",
        entityId: invoiceId,
        details: `Deleted invoice ${existingInvoice.invoiceNumber}`
      });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting invoice:", error);
      res.status(500).json({ error: error.message || "Failed to delete invoice" });
    }
  });

  // Merge multiple invoices into one
  app.post("/api/invoices/merge", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const { invoiceIds } = req.body;

      if (!Array.isArray(invoiceIds) || invoiceIds.length < 2) {
        return res.status(400).json({ error: "At least 2 invoice IDs are required to merge" });
      }

      // Fetch all invoices to merge
      const invoicesToMerge = await Promise.all(
        invoiceIds.map(id => storage.getInvoiceById(id))
      );

      // Validate all invoices exist and belong to user
      for (const invoice of invoicesToMerge) {
        if (!invoice || invoice.userId !== req.user.id) {
          return res.status(404).json({ error: "One or more invoices not found" });
        }
        if (invoice.status === 'merged' || invoice.status === 'paid') {
          return res.status(400).json({ error: "Cannot merge invoices that are already merged or paid" });
        }
      }

      // Validate all invoices are for the same client
      const clientNames = new Set(invoicesToMerge.map(inv => inv!.clientName));
      if (clientNames.size > 1) {
        return res.status(400).json({ error: "All invoices must be for the same client" });
      }

      // Calculate combined totals
      const firstInvoice = invoicesToMerge[0]!;
      const combinedAmount = invoicesToMerge.reduce((sum, inv) => sum + Number(inv!.amount || 0), 0);
      const combinedTaxAmount = invoicesToMerge.reduce((sum, inv) => sum + Number(inv!.taxAmount || 0), 0);
      const combinedTotalAmount = invoicesToMerge.reduce((sum, inv) => sum + Number(inv!.totalAmount || inv!.amount || 0), 0);

      // Build combined notes with reference to original invoices
      const invoiceRefs = invoicesToMerge.map(inv => `#${inv!.invoiceNumber}`).join(', ');
      const combinedNotes = `Combined invoice (includes: ${invoiceRefs})\n\n${invoicesToMerge.map(inv => {
        return `${inv!.invoiceNumber}: £${Number(inv!.totalAmount || inv!.amount).toFixed(2)}${inv!.notes ? ` - ${inv!.notes}` : ''}`;
      }).join('\n')}`;

      // Create new combined invoice
      const newInvoice = await storage.createInvoice({
        userId: req.user.id,
        clientName: firstInvoice.clientName,
        clientEmail: firstInvoice.clientEmail,
        clientAddress: firstInvoice.clientAddress,
        clientPhone: firstInvoice.clientPhone,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        amount: combinedAmount,
        taxAmount: combinedTaxAmount,
        paymentTerms: firstInvoice.paymentTerms,
        notes: combinedNotes,
        status: 'draft',
        paymentMethodId: firstInvoice.paymentMethodId,
        mergedFromInvoiceIds: invoiceIds.join(','),
      });

      // Mark original invoices as merged
      for (const invoice of invoicesToMerge) {
        await storage.updateInvoice(invoice!.id, {
          status: 'merged',
          mergedIntoInvoiceId: newInvoice.id,
        });
      }

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "merged",
        entityType: "invoice",
        entityId: newInvoice.id,
        details: `Combined ${invoicesToMerge.length} invoices (${invoiceRefs}) into ${newInvoice.invoiceNumber}`
      });

      res.json(newInvoice);
    } catch (error: any) {
      console.error("Error merging invoices:", error);
      res.status(500).json({ error: error.message || "Failed to merge invoices" });
    }
  });

  app.get("/api/gigs/:id/invoices", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const gigId = parseInt(req.params.id);
      const gig = await storage.getGigById(gigId);

      if (!gig || gig.userId !== req.user.id) {
        return res.status(404).json({ error: "Gig not found" });
      }

      const invoices = await storage.getInvoicesByGigId(gigId);
      res.json(invoices);
    } catch (error: any) {
      console.error("Error fetching gig invoices:", error);
      res.status(500).json({ error: error.message || "Failed to fetch gig invoices" });
    }
  });

  // ===== SERVICE ROUTES =====
  // Get user's services
  app.get("/api/services", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const services = await storage.getServicesByUserId(req.user.id);
      res.json(services);
    } catch (error: any) {
      console.error("Error fetching services:", error);
      res.status(500).json({ error: error.message || "Failed to fetch services" });
    }
  });

  // Create new service
  app.post("/api/services", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const serviceData = insertServiceSchema.parse(req.body);
      const newService = await storage.createService({
        ...serviceData,
        userId: req.user.id
      });

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "service",
        entityId: newService.id,
        details: `Created service: ${newService.name}`
      });

      res.status(201).json(newService);
    } catch (error: any) {
      console.error("Error creating service:", error);
      res.status(500).json({ error: error.message || "Failed to create service" });
    }
  });

  // Update service
  app.put("/api/services/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const serviceId = parseInt(req.params.id);
      const existingService = await storage.getServiceById(serviceId);

      if (!existingService || existingService.userId !== req.user.id) {
        return res.status(404).json({ error: "Service not found" });
      }

      const updateData = insertServiceSchema.partial().parse(req.body);
      const updatedService = await storage.updateService(serviceId, updateData);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "service",
        entityId: serviceId,
        details: `Updated service: ${updatedService.name}`
      });

      res.json(updatedService);
    } catch (error: any) {
      console.error("Error updating service:", error);
      res.status(500).json({ error: error.message || "Failed to update service" });
    }
  });

  // Delete service
  app.delete("/api/services/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const serviceId = parseInt(req.params.id);
      const existingService = await storage.getServiceById(serviceId);

      if (!existingService || existingService.userId !== req.user.id) {
        return res.status(404).json({ error: "Service not found" });
      }

      await storage.deleteService(serviceId);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "deleted",
        entityType: "service",
        entityId: serviceId,
        details: `Deleted service: ${existingService.name}`
      });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting service:", error);
      res.status(500).json({ error: error.message || "Failed to delete service" });
    }
  });

  // ===== GIG SERVICE ROUTES =====
  // Get services for a specific gig
  app.get("/api/gigs/:id/services", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const gigId = parseInt(req.params.id);
      const gig = await storage.getGigById(gigId);

      if (!gig || gig.userId !== req.user.id) {
        return res.status(404).json({ error: "Gig not found" });
      }

      const gigServices = await storage.getGigServicesByGigId(gigId);
      res.json(gigServices);
    } catch (error: any) {
      console.error("Error fetching gig services:", error);
      res.status(500).json({ error: error.message || "Failed to fetch gig services" });
    }
  });

  // Add service to gig
  app.post("/api/gigs/:id/services", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const gigId = parseInt(req.params.id);
      const gig = await storage.getGigById(gigId);

      if (!gig || gig.userId !== req.user.id) {
        return res.status(404).json({ error: "Gig not found" });
      }

      const gigServiceData = insertGigServiceSchema.parse(req.body);
      const newGigService = await storage.addServiceToGig({
        ...gigServiceData,
        gigId
      });

      // Get the service details for activity log
      const service = await storage.getServiceById(gigServiceData.serviceId);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "gig_service",
        entityId: newGigService.id,
        details: `Added service "${service?.name}" to gig: ${gig.title}`
      });

      res.status(201).json(newGigService);
    } catch (error: any) {
      console.error("Error adding service to gig:", error);
      res.status(500).json({ error: error.message || "Failed to add service to gig" });
    }
  });

  // Update gig service
  app.put("/api/gig-services/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const gigServiceId = parseInt(req.params.id);
      
      // Get the gig service directly by ID
      const gigService = await storage.getGigServiceById(gigServiceId);
      
      if (!gigService) {
        return res.status(404).json({ error: "Gig service not found" });
      }

      // Verify the user owns the gig
      const gig = await storage.getGigById(gigService.gigId);
      if (!gig || gig.userId !== req.user.id) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const updateData = insertGigServiceSchema.partial().parse(req.body);
      const updatedGigService = await storage.updateGigService(gigServiceId, updateData);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "gig_service",
        entityId: gigServiceId,
        details: `Updated service in gig: ${gig.title}`
      });

      res.json(updatedGigService);
    } catch (error: any) {
      console.error("Error updating gig service:", error);
      res.status(500).json({ error: error.message || "Failed to update gig service" });
    }
  });

  // Remove service from gig
  app.delete("/api/gig-services/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const gigServiceId = parseInt(req.params.id);

      await storage.removeServiceFromGig(gigServiceId);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "deleted",
        entityType: "gig_service",
        entityId: gigServiceId,
        details: `Removed service from gig`
      });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error removing service from gig:", error);
      res.status(500).json({ error: error.message || "Failed to remove service from gig" });
    }
  });

  // ===== LOCATION ROUTES =====
  // Get user's locations
  app.get("/api/locations", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const locations = await storage.getLocationsByUserId(req.user.id);
      res.json(locations);
    } catch (error: any) {
      console.error("Error fetching locations:", error);
      res.status(500).json({ error: error.message || "Failed to fetch locations" });
    }
  });

  // Get location by ID
  app.get("/api/locations/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const locationId = parseInt(req.params.id);
      const location = await storage.getLocationById(locationId);

      if (!location || location.userId !== req.user.id) {
        return res.status(404).json({ error: "Location not found" });
      }

      res.json(location);
    } catch (error: any) {
      console.error("Error fetching location:", error);
      res.status(500).json({ error: error.message || "Failed to fetch location" });
    }
  });

  // Create new location
  app.post("/api/locations", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const locationData = insertLocationSchema.parse(req.body);
      const newLocation = await storage.createLocation({
        ...locationData,
        userId: req.user.id
      });

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "location",
        entityId: newLocation.id,
        details: `Created location: ${newLocation.venueName}`
      });

      res.status(201).json(newLocation);
    } catch (error: any) {
      console.error("Error creating location:", error);
      res.status(500).json({ error: error.message || "Failed to create location" });
    }
  });

  // Update location
  app.put("/api/locations/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const locationId = parseInt(req.params.id);
      const existingLocation = await storage.getLocationById(locationId);

      if (!existingLocation || existingLocation.userId !== req.user.id) {
        return res.status(404).json({ error: "Location not found" });
      }

      const updateData = insertLocationSchema.partial().parse(req.body);
      const updatedLocation = await storage.updateLocation(locationId, updateData);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "location",
        entityId: locationId,
        details: `Updated location: ${updatedLocation.venueName}`
      });

      res.json(updatedLocation);
    } catch (error: any) {
      console.error("Error updating location:", error);
      res.status(500).json({ error: error.message || "Failed to update location" });
    }
  });

  // Delete location
  app.delete("/api/locations/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const locationId = parseInt(req.params.id);
      const existingLocation = await storage.getLocationById(locationId);

      if (!existingLocation || existingLocation.userId !== req.user.id) {
        return res.status(404).json({ error: "Location not found" });
      }

      await storage.deleteLocation(locationId);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "deleted",
        entityType: "location",
        entityId: locationId,
        details: `Deleted location: ${existingLocation.venueName}`
      });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting location:", error);
      res.status(500).json({ error: error.message || "Failed to delete location" });
    }
  });

  // ===== WAITLIST ROUTES =====

  // Public endpoint to look up a waitlist entry by referral code (for confirmation page)
  app.get("/api/waitlist/by-code/:code", async (req, res) => {
    try {
      const entry = await storage.getWaitlistByReferralCode(req.params.code);
      if (!entry) {
        return res.status(404).json({ error: "Not found" });
      }
      // Return safe subset: referralCode, referralCount, email (masked), role
      const maskedEmail = entry.email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '*'.repeat(Math.max(1, b.length)) + c);
      res.json({
        referralCode: entry.referralCode,
        referralCount: entry.referralCount,
        maskedEmail,
        role: entry.role,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Public endpoint to join waitlist (no authentication required)
  app.post("/api/waitlist", async (req, res) => {
    try {
      const waitlistData = insertWaitlistSchema.parse(req.body);

      // Check if email already exists
      const existingEntry = await storage.getWaitlistByEmail(waitlistData.email);
      if (existingEntry) {
        return res.status(409).json({ 
          error: "Email already exists in waitlist",
          message: "You're already on our waitlist! We'll notify you when early access is available.",
          referralCode: existingEntry.referralCode,
        });
      }

      // Resolve referrer from refCode
      let referredById: number | undefined;
      if (waitlistData.refCode) {
        const referrer = await storage.getWaitlistByReferralCode(waitlistData.refCode);
        if (referrer) {
          referredById = referrer.id;
        }
      }

      // Generate unique referral code (8 char alphanumeric)
      const referralCode = Math.random().toString(36).substring(2, 6).toUpperCase() +
        Math.random().toString(36).substring(2, 6).toUpperCase();

      // Strip refCode from insert data (not a real column)
      const { refCode: _refCode, ...insertData } = waitlistData;

      const waitlistEntry = await storage.createWaitlistEntry({
        ...insertData,
        referralCode,
        referredBy: referredById ?? null,
        referralCount: 0,
      } as any);

      console.log(`[WAITLIST] New signup: ${waitlistEntry.email} as ${waitlistEntry.role}, ref code: ${referralCode}`);

      // Increment referrer count and potentially send milestone email
      if (referredById) {
        storage.incrementReferralCount(referredById)
          .then(async (updatedReferrer) => {
            console.log(`[WAITLIST] Referrer ${referredById} now has ${updatedReferrer.referralCount} referrals`);
            if (updatedReferrer.referralCount === 3) {
              const proCode = 'JAMJAR-PRO-6M-' + updatedReferrer.referralCode;
              EmailService.sendReferralMilestoneEmail(updatedReferrer.email, proCode)
                .then(() => console.log(`[WAITLIST] Milestone email sent to ${updatedReferrer.email}`))
                .catch((err: any) => console.error(`[WAITLIST] Milestone email error:`, err));
            }
          })
          .catch((err: any) => console.error(`[WAITLIST] Failed to increment referral count:`, err));
      }

      // Send referral confirmation email (don't block response)
      const appBaseUrl = process.env.APP_BASE_URL || `https://${req.get('host')}`;
      EmailService.sendReferralConfirmationEmail(waitlistEntry.email, waitlistEntry.role, referralCode, appBaseUrl)
        .then((sent) => {
          if (sent) {
            console.log(`[WAITLIST] Referral confirmation email sent to ${waitlistEntry.email}`);
          } else {
            console.log(`[WAITLIST] Failed to send referral confirmation email to ${waitlistEntry.email}`);
          }
        })
        .catch((error) => {
          console.error(`[WAITLIST] Error sending referral confirmation email to ${waitlistEntry.email}:`, error);
        });

      res.status(201).json({
        success: true,
        message: "Successfully joined the waitlist!",
        entry: waitlistEntry,
        referralCode,
      });
    } catch (error: any) {
      console.error("Error creating waitlist entry:", error);
      res.status(400).json({ error: error.message || "Failed to join waitlist" });
    }
  });

  // Admin endpoint to get all waitlist entries (requires authentication)
  app.get("/api/waitlist", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const entries = await storage.getWaitlistEntries();
      res.json(entries);
    } catch (error: any) {
      console.error("Error fetching waitlist entries:", error);
      res.status(500).json({ error: error.message || "Failed to fetch waitlist entries" });
    }
  });

  // ===== PAYMENT METHOD ROUTES =====
  // Get all payment methods for the authenticated user
  app.get("/api/payment-methods", async (req, res) => {
    console.log("[Payment Methods API] Request received, authenticated:", req.isAuthenticated());
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const paymentMethods = await storage.getPaymentMethodsByUserId(req.user.id);
      console.log("[Payment Methods API] Found", paymentMethods.length, "payment methods for user", req.user.id);
      res.json(paymentMethods);
    } catch (error: any) {
      console.error("[Payment Methods API] Error:", error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Get a single payment method by ID
  app.get("/api/payment-methods/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid payment method ID" });
    
    try {
      const paymentMethod = await storage.getPaymentMethodById(id);
      if (!paymentMethod) return res.status(404).json({ error: "Payment method not found" });
      if (paymentMethod.userId !== req.user.id) return res.sendStatus(403);
      
      res.json(paymentMethod);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get the default payment method
  app.get("/api/payment-methods/default", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const paymentMethod = await storage.getDefaultPaymentMethod(req.user.id);
      res.json(paymentMethod || null);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create a new payment method
  app.post("/api/payment-methods", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const { type, label, isDefault, accountName, sortCode, accountNumber, iban, bic, paypalEmail } = req.body;
      
      if (!type || !label) {
        return res.status(400).json({ error: "Type and label are required" });
      }
      
      // Validate based on payment type
      if (type === 'uk_bank' && (!sortCode || !accountNumber)) {
        return res.status(400).json({ error: "UK bank transfer requires sort code and account number" });
      }
      if (type === 'iban' && !iban) {
        return res.status(400).json({ error: "IBAN payment method requires IBAN" });
      }
      if (type === 'paypal' && !paypalEmail) {
        return res.status(400).json({ error: "PayPal requires email address" });
      }
      
      // If this is set as default, unset other defaults first
      if (isDefault) {
        const existingMethods = await storage.getPaymentMethodsByUserId(req.user.id);
        for (const method of existingMethods) {
          if (method.isDefault) {
            await storage.updatePaymentMethod(method.id, { isDefault: false });
          }
        }
      }
      
      const paymentMethod = await storage.createPaymentMethod({
        userId: req.user.id,
        type,
        label,
        isDefault: isDefault || false,
        accountName: accountName || null,
        sortCode: sortCode || null,
        accountNumber: accountNumber || null,
        iban: iban || null,
        bic: bic || null,
        paypalEmail: paypalEmail || null,
      });
      
      res.status(201).json(paymentMethod);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update a payment method
  app.patch("/api/payment-methods/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid payment method ID" });
    
    try {
      const existing = await storage.getPaymentMethodById(id);
      if (!existing) return res.status(404).json({ error: "Payment method not found" });
      if (existing.userId !== req.user.id) return res.sendStatus(403);
      
      const { isDefault, ...otherData } = req.body;
      
      // If setting as default, unset other defaults first
      if (isDefault) {
        await storage.setDefaultPaymentMethod(req.user.id, id);
      }
      
      const paymentMethod = await storage.updatePaymentMethod(id, {
        ...otherData,
        isDefault: isDefault !== undefined ? isDefault : existing.isDefault,
      });
      
      res.json(paymentMethod);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete a payment method
  app.delete("/api/payment-methods/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid payment method ID" });
    
    try {
      const existing = await storage.getPaymentMethodById(id);
      if (!existing) return res.status(404).json({ error: "Payment method not found" });
      if (existing.userId !== req.user.id) return res.sendStatus(403);
      
      await storage.deletePaymentMethod(id);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Set a payment method as default
  app.post("/api/payment-methods/:id/default", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid payment method ID" });
    
    try {
      const existing = await storage.getPaymentMethodById(id);
      if (!existing) return res.status(404).json({ error: "Payment method not found" });
      if (existing.userId !== req.user.id) return res.sendStatus(403);
      
      await storage.setDefaultPaymentMethod(req.user.id, id);
      
      const updated = await storage.getPaymentMethodById(id);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ===== CONTACT/SUPPORT ROUTES =====
  // Public endpoint for customer support contact
  app.post("/api/contact", async (req, res) => {
    try {
      const { email, subject, message } = req.body;
      
      if (!email || !subject || !message) {
        return res.status(400).json({ error: "Email, subject, and message are required" });
      }

      // Send support acknowledgment email
      const emailSent = await EmailService.sendSupportAcknowledgment(email, subject);
      
      // Log the contact message (in a real app, you'd save this to a database)
      console.log(`[CONTACT] New support message from ${email}: ${subject}`);
      console.log(`[CONTACT] Message: ${message}`);
      
      res.status(200).json({
        success: true,
        message: emailSent 
          ? "Message received! We'll get back to you within 24 hours."
          : "Message received! We'll get back to you within 24 hours. (Note: email confirmation may be delayed)"
      });
    } catch (error: any) {
      console.error("Error processing contact form:", error);
      res.status(500).json({ error: "Failed to process contact form" });
    }
  });

  // Admin endpoint to delete waitlist entry (requires authentication)
  app.delete("/api/waitlist/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid waitlist entry ID" });

      await storage.deleteWaitlistEntry(id);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting waitlist entry:", error);
      res.status(500).json({ error: error.message || "Failed to delete waitlist entry" });
    }
  });

  // ===== MANAGER-ARTIST ROUTES =====
  // Get all managed artists for the authenticated manager
  app.get("/api/manager/artists", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const managedArtists = await storage.getManagedArtists(req.user.id);
      
      // Enrich with artist details for accepted invitations
      const enrichedArtists = await Promise.all(managedArtists.map(async (ma) => {
        let artistDetails = null;
        let artistStats = { totalGigs: 0, upcomingGigs: 0, monthlyRevenue: 0 };
        
        if (ma.artistId && ma.invitationStatus === 'accepted') {
          artistDetails = await storage.getUser(ma.artistId);
          
          // Get artist stats
          const gigs = await storage.getGigsByUserId(ma.artistId);
          const now = new Date();
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          
          artistStats.totalGigs = gigs.length;
          artistStats.upcomingGigs = gigs.filter(g => new Date(g.date) >= now).length;
          artistStats.monthlyRevenue = gigs
            .filter(g => new Date(g.date) >= startOfMonth && g.paymentStatus === 'fully_paid')
            .reduce((sum, g) => sum + (parseFloat(g.amount as string) || 0), 0);
        }
        
        return {
          ...ma,
          artist: artistDetails ? {
            id: artistDetails.id,
            fullName: artistDetails.fullName || artistDetails.username,
            email: artistDetails.email,
            profileImage: artistDetails.profileImage,
            genre: artistDetails.genre,
          } : null,
          stats: artistStats,
        };
      }));
      
      res.json(enrichedArtists);
    } catch (error: any) {
      console.error("[Manager API] Error fetching managed artists:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Invite an artist
  app.post("/api/manager/artists/invite", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const { email, permissions, commissionRate } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }
      
      // Check if already invited
      const existingArtists = await storage.getManagedArtists(req.user.id);
      const alreadyInvited = existingArtists.find(ma => ma.invitedEmail === email);
      if (alreadyInvited) {
        return res.status(409).json({ error: "This artist has already been invited" });
      }
      
      const invitation = await storage.inviteArtist(req.user.id, {
        invitedEmail: email,
        permissions: permissions || 'edit',
        commissionRate: commissionRate || '15',
      });
      
      // TODO: Send invitation email via Resend
      console.log(`[Manager API] Invitation sent to ${email} from manager ${req.user.id}`);
      
      res.status(201).json(invitation);
    } catch (error: any) {
      console.error("[Manager API] Error inviting artist:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Add manual artist (no invitation needed)
  app.post("/api/manager/artists/manual", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const { artistName, email, genre, notes, permissions, commissionRate } = req.body;
      
      if (!artistName) {
        return res.status(400).json({ error: "Artist name is required" });
      }
      
      const manualArtist = await storage.addManualArtist(req.user.id, {
        artistName,
        email: email || undefined,
        genre: genre || undefined,
        notes: notes || undefined,
        permissions: permissions || 'view',
        commissionRate: commissionRate || '15',
      });
      
      console.log(`[Manager API] Manual artist "${artistName}" added by manager ${req.user.id}`);
      
      res.status(201).json(manualArtist);
    } catch (error: any) {
      console.error("[Manager API] Error adding manual artist:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Update managed artist (permissions, commission rate)
  app.patch("/api/manager/artists/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    
    try {
      const existing = await storage.getManagedArtistById(id);
      if (!existing) return res.status(404).json({ error: "Not found" });
      if (existing.managerId !== req.user.id) return res.sendStatus(403);
      
      const updated = await storage.updateManagedArtist(id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Remove managed artist
  app.delete("/api/manager/artists/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    
    try {
      const existing = await storage.getManagedArtistById(id);
      if (!existing) return res.status(404).json({ error: "Not found" });
      if (existing.managerId !== req.user.id) return res.sendStatus(403);
      
      await storage.removeManagedArtist(id);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get pending invitations for the logged-in artist
  app.get("/api/artist/invitations", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const invitations = await storage.getPendingInvitationsForEmail(req.user.email);
      
      // Enrich with manager details
      const enrichedInvitations = await Promise.all(invitations.map(async (inv) => {
        const manager = await storage.getUser(inv.managerId);
        return {
          ...inv,
          manager: manager ? {
            id: manager.id,
            fullName: manager.fullName || manager.username,
            email: manager.email,
            profileImage: manager.profileImage,
          } : null,
        };
      }));
      
      res.json(enrichedInvitations);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Accept invitation
  app.post("/api/artist/invitations/:id/accept", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    
    try {
      const invitation = await storage.getManagedArtistById(id);
      if (!invitation) return res.status(404).json({ error: "Invitation not found" });
      if (invitation.invitedEmail !== req.user.email) return res.sendStatus(403);
      if (invitation.invitationStatus !== 'pending') {
        return res.status(400).json({ error: "Invitation is no longer pending" });
      }
      
      const updated = await storage.acceptInvitation(id, req.user.id);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Decline invitation
  app.post("/api/artist/invitations/:id/decline", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    
    try {
      const invitation = await storage.getManagedArtistById(id);
      if (!invitation) return res.status(404).json({ error: "Invitation not found" });
      if (invitation.invitedEmail !== req.user.email) return res.sendStatus(403);
      
      const updated = await storage.declineInvitation(id);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get aggregated gigs for all managed artists (for manager calendar)
  app.get("/api/manager/gigs", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const managedArtists = await storage.getManagedArtists(req.user.id);
      const acceptedArtists = managedArtists.filter(ma => ma.invitationStatus === 'accepted' && ma.artistId);
      
      const allGigs: any[] = [];
      
      for (const ma of acceptedArtists) {
        if (ma.artistId) {
          const artistGigs = await storage.getGigsByUserId(ma.artistId);
          const artist = await storage.getUser(ma.artistId);
          
          artistGigs.forEach(gig => {
            allGigs.push({
              ...gig,
              artistId: ma.artistId,
              artistName: artist?.fullName || artist?.username || 'Unknown',
              commissionRate: ma.commissionRate,
            });
          });
        }
      }
      
      // Sort by date
      allGigs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      res.json(allGigs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get aggregated invoices for all managed artists
  app.get("/api/manager/invoices", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const managedArtists = await storage.getManagedArtists(req.user.id);
      const acceptedArtists = managedArtists.filter(ma => ma.invitationStatus === 'accepted' && ma.artistId);
      
      const allInvoices: any[] = [];
      
      for (const ma of acceptedArtists) {
        if (ma.artistId) {
          const artistInvoices = await storage.getInvoicesByUserId(ma.artistId);
          const artist = await storage.getUser(ma.artistId);
          
          artistInvoices.forEach(invoice => {
            allInvoices.push({
              ...invoice,
              artistId: ma.artistId,
              artistName: artist?.fullName || artist?.username || 'Unknown',
              commissionRate: ma.commissionRate,
            });
          });
        }
      }
      
      // Sort by date (newest first)
      allInvoices.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      res.json(allInvoices);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Manager dashboard stats
  app.get("/api/manager/stats", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const managedArtists = await storage.getManagedArtists(req.user.id);
      const acceptedArtists = managedArtists.filter(ma => ma.invitationStatus === 'accepted' && ma.artistId);
      
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      let totalGigs = 0;
      let upcomingGigs = 0;
      let monthlyRevenue = 0;
      let totalCommission = 0;
      let pendingPayouts = 0;
      
      for (const ma of acceptedArtists) {
        if (ma.artistId) {
          const gigs = await storage.getGigsByUserId(ma.artistId);
          totalGigs += gigs.length;
          upcomingGigs += gigs.filter(g => new Date(g.date) >= now).length;
          
          const commissionRate = parseFloat(ma.commissionRate as string) / 100;
          
          gigs.forEach(gig => {
            const amount = parseFloat(gig.amount as string) || 0;
            if (new Date(gig.date) >= startOfMonth && gig.paymentStatus === 'fully_paid') {
              monthlyRevenue += amount;
              totalCommission += amount * commissionRate;
            }
            if (gig.paymentStatus === 'fully_paid') {
              // Simplified: assume all paid gigs need payout
              pendingPayouts += amount * (1 - commissionRate);
            }
          });
        }
      }
      
      res.json({
        managedArtistsCount: acceptedArtists.length,
        pendingInvitations: managedArtists.filter(ma => ma.invitationStatus === 'pending').length,
        totalGigs,
        upcomingGigs,
        monthlyRevenue,
        totalCommission,
        pendingPayouts,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Public booking form routes (no auth required)
  // GET /api/book/:username - check if user accepts bookings
  app.get("/api/book/:username", async (req, res) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ error: "Musician not found" });
      }
      if (!user.bookingFormEnabled) {
        return res.status(403).json({ error: "not_accepting_bookings" });
      }
      res.json({
        musicianName: user.fullName || user.username,
        username: user.username,
        bookingFormMessage: user.bookingFormMessage || null,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/book/:username - submit booking enquiry
  app.post("/api/book/:username", async (req, res) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ error: "Musician not found" });
      }
      if (!user.bookingFormEnabled) {
        return res.status(403).json({ error: "not_accepting_bookings" });
      }

      const validated = insertBookingEnquirySchema.parse(req.body);

      // Build gig title
      const gigTitle = `Enquiry: ${validated.eventType} - ${validated.clientName}`;

      // Create a gig with status "enquiry"
      const gig = await storage.createGig({
        userId: user.id,
        title: gigTitle,
        venueName: validated.venue || "TBC",
        venueAddress: null,
        city: null,
        country: null,
        what3words: null,
        parking: null,
        loadIn: null,
        venueContact: validated.clientName,
        venuePhone: validated.clientPhone || null,
        venueEmail: validated.clientEmail,
        latitude: null,
        longitude: null,
        locationId: null,
        date: validated.preferredDate,
        time: null,
        amount: validated.estimatedBudget ? parseFloat(validated.estimatedBudget.replace(/[^0-9.]/g, "")) || null : null,
        status: "enquiry",
        paymentStatus: "not_paid",
        invoice: null,
        notes: [
          validated.message ? `Client message: ${validated.message}` : null,
          `Client: ${validated.clientName}`,
          `Email: ${validated.clientEmail}`,
          validated.clientPhone ? `Phone: ${validated.clientPhone}` : null,
          `Event type: ${validated.eventType}`,
          validated.estimatedBudget ? `Budget: ${validated.estimatedBudget}` : null,
        ].filter(Boolean).join("\n"),
      });

      // Send confirmation email to client
      try {
        await EmailService.sendEmail({
          to: validated.clientEmail,
          subject: `Booking enquiry received - ${user.fullName || user.username}`,
          text: `Hi ${validated.clientName},\n\nThank you for your booking enquiry! ${user.fullName || user.username} has received your request and will be in touch soon.\n\nEnquiry details:\n- Event type: ${validated.eventType}\n- Preferred date: ${validated.preferredDate}\n- Venue: ${validated.venue || "TBC"}\n- Budget: ${validated.estimatedBudget || "Not specified"}\n\nWe look forward to working with you!\n\n---\nPowered by JamJar Pro | www.jamjarpro.com`,
          html: `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>body{font-family:'Segoe UI',sans-serif;line-height:1.6;color:#333;margin:0;padding:0;background:#f8f9fa}.container{max-width:600px;margin:0 auto;background:#fff}.header{background:linear-gradient(135deg,#1f2937,#374151);color:#fff;padding:40px 30px;text-align:center}.content{padding:40px 30px}.detail{background:#f9fafb;border-left:4px solid #6366f1;padding:12px 16px;margin:8px 0;border-radius:4px}.footer{background:#f3f4f6;padding:20px;text-align:center;font-size:13px;color:#6b7280}</style></head><body><div class="container"><div class="header"><div style="font-size:24px;font-weight:bold;margin-bottom:8px">🎵 JamJar Pro</div><h1 style="margin:0;font-size:22px">Booking Enquiry Received!</h1></div><div class="content"><p>Hi <strong>${validated.clientName}</strong>,</p><p>Thank you for your booking enquiry! <strong>${user.fullName || user.username}</strong> has received your request and will be in touch soon.</p><h3 style="color:#1f2937">Your enquiry details:</h3><div class="detail"><strong>Event type:</strong> ${validated.eventType}</div><div class="detail"><strong>Preferred date:</strong> ${validated.preferredDate}</div><div class="detail"><strong>Venue:</strong> ${validated.venue || "TBC"}</div><div class="detail"><strong>Budget:</strong> ${validated.estimatedBudget || "Not specified"}</div>${validated.message ? `<div class="detail"><strong>Your message:</strong> ${validated.message}</div>` : ""}</div><div class="footer"><p>Powered by <a href="https://www.jamjarpro.com" style="color:#6366f1">JamJar Pro</a> — the musician's back office</p></div></div></body></html>`
        });
      } catch (emailErr) {
        console.error("[BOOKING] Failed to send client confirmation email:", emailErr);
      }

      // Send notification email to musician
      try {
        if (user.email) {
          await EmailService.sendEmail({
            to: user.email,
            subject: `New booking enquiry from ${validated.clientName}`,
            text: `Hi ${user.fullName || user.username},\n\nYou have a new booking enquiry!\n\nFrom: ${validated.clientName}\nEmail: ${validated.clientEmail}\nPhone: ${validated.clientPhone || "Not provided"}\nEvent type: ${validated.eventType}\nPreferred date: ${validated.preferredDate}\nVenue: ${validated.venue || "TBC"}\nBudget: ${validated.estimatedBudget || "Not specified"}\n\nMessage:\n${validated.message || "(No message)"}\n\nLog in to JamJar Pro to view and manage this enquiry.\n\n---\nJamJar Pro | www.jamjarpro.com`,
            html: `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>body{font-family:'Segoe UI',sans-serif;line-height:1.6;color:#333;margin:0;padding:0;background:#f8f9fa}.container{max-width:600px;margin:0 auto;background:#fff}.header{background:linear-gradient(135deg,#1f2937,#374151);color:#fff;padding:40px 30px;text-align:center}.content{padding:40px 30px}.detail{background:#f9fafb;border-left:4px solid #6366f1;padding:12px 16px;margin:8px 0;border-radius:4px}.btn{display:inline-block;background:#6366f1;color:#fff!important;padding:14px 28px;text-decoration:none;border-radius:8px;margin:24px 0;font-weight:600}.footer{background:#f3f4f6;padding:20px;text-align:center;font-size:13px;color:#6b7280}</style></head><body><div class="container"><div class="header"><div style="font-size:24px;font-weight:bold;margin-bottom:8px">🎵 JamJar Pro</div><h1 style="margin:0;font-size:22px">New Booking Enquiry!</h1></div><div class="content"><p>Hi <strong>${user.fullName || user.username}</strong>,</p><p>You have a new booking enquiry from <strong>${validated.clientName}</strong>.</p><h3 style="color:#1f2937">Enquiry details:</h3><div class="detail"><strong>From:</strong> ${validated.clientName}</div><div class="detail"><strong>Email:</strong> ${validated.clientEmail}</div><div class="detail"><strong>Phone:</strong> ${validated.clientPhone || "Not provided"}</div><div class="detail"><strong>Event type:</strong> ${validated.eventType}</div><div class="detail"><strong>Preferred date:</strong> ${validated.preferredDate}</div><div class="detail"><strong>Venue:</strong> ${validated.venue || "TBC"}</div><div class="detail"><strong>Budget:</strong> ${validated.estimatedBudget || "Not specified"}</div>${validated.message ? `<div class="detail"><strong>Message:</strong> ${validated.message}</div>` : ""}<div style="text-align:center"><a href="https://www.jamjarpro.com/gigs" class="btn">View in JamJar Pro</a></div></div><div class="footer"><p><strong>JamJar Pro</strong> — Built for musicians, by musicians</p></div></div></body></html>`
          });
        }
      } catch (emailErr) {
        console.error("[BOOKING] Failed to send musician notification email:", emailErr);
      }

      res.status(201).json({ success: true, gigId: gig.id });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Validation failed", details: error.errors });
      }
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}