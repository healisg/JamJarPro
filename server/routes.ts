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
  insertMileageLogSchema,
  insertGigMemberSchema,
  insertGigGearSchema,
  insertQuoteSchema,
  insertContentSubmissionSchema,
  updateContentSubmissionSchema,
  QuoteLineItem,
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
import { initBuckets, uploadFile, createSignedUrl, deleteFile, getPublicUrl, isSupabaseKey, BUCKETS } from "./supabase-storage";
import { EmailService } from "./email-service";
import { db, pool } from "./db";
import { invoices, clients, gigs, quotes } from "@shared/schema";
import { eq, isNull, and, sql as sqlExpr } from "drizzle-orm";
import { 
  calculateUKTax, 
  projectAnnualTax, 
  getCurrentTaxYear, 
  getAllTaxYears, 
  getTaxYearDateRange,
  isDateInTaxYear,
  getTaxYearConfig
} from "./utils/uk-tax";
import { transactionRoutes } from "./transactionRoutes";

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn('Missing STRIPE_SECRET_KEY - Stripe functionality will be limited');
}

// ─── One-time startup migration: mark all pre-existing users as onboarding done ───
// Runs synchronously at startup (before the HTTP server accepts connections) so
// no concurrent registrations can be swept in.  Tracked in server_migrations so
// it executes exactly once across all restarts.  Wrapped in a DB transaction
// with INSERT … ON CONFLICT DO NOTHING so concurrent instance startups are
// safe — whichever instance claims the row first runs the UPDATE; others skip.
// Any failure throws so the server refuses to start in an inconsistent state.
async function migrateOnboardingFlags() {
  // Acquire a dedicated pool client so we can run an explicit transaction.
  const client = await pool.connect();
  try {
    // Ensure the migrations tracking table exists (DDL, outside transaction).
    await client.query(`
      CREATE TABLE IF NOT EXISTS server_migrations (
        id TEXT PRIMARY KEY,
        ran_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await client.query("BEGIN");

    // Capture the cutoff timestamp inside the transaction.
    const cutoffRes = await client.query("SELECT NOW() AS cutoff");
    const cutoff: string = cutoffRes.rows[0].cutoff;

    // Atomically claim the migration.  ON CONFLICT DO NOTHING means a second
    // concurrent startup will get rowCount=0 and skip the backfill.
    const claim = await client.query(`
      INSERT INTO server_migrations (id) VALUES ('onboarding_backfill_v1')
      ON CONFLICT (id) DO NOTHING
    `);

    if (claim.rowCount && claim.rowCount > 0) {
      // We own this migration — backfill all users created before this moment.
      await client.query(
        `UPDATE users
         SET onboarding_dismissed = true
         WHERE onboarding_dismissed = false
           AND created_at <= $1`,
        [cutoff]
      );
      console.log("[MIGRATION] Onboarding flags backfill complete: all existing users grandfathered.");
    }
    // else: another instance already ran this migration — nothing to do.

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err; // Re-throw so server startup fails loudly on migration error.
  } finally {
    client.release();
  }
}

// ─── One-time startup migration: backfill clients from historic invoice data ───
async function migrateClientsFromInvoices() {
  try {
    // Fetch invoices that have a clientName but no clientId
    const unlinked = await db
      .select({
        id: invoices.id,
        userId: invoices.userId,
        clientName: invoices.clientName,
        clientEmail: invoices.clientEmail,
        clientPhone: invoices.clientPhone,
        clientAddress: invoices.clientAddress,
      })
      .from(invoices)
      .where(isNull(invoices.clientId))
      .then(rows => rows.filter(r => r.clientName && r.clientName.trim() !== ""));

    if (unlinked.length === 0) return;

    // Group by (userId, clientName)
    const grouped = new Map<string, typeof unlinked[0]>();
    for (const inv of unlinked) {
      const key = `${inv.userId}::${inv.clientName.trim().toLowerCase()}`;
      if (!grouped.has(key)) grouped.set(key, inv);
    }

    let created = 0;
    let linked = 0;

    for (const [, inv] of grouped) {
      const name = inv.clientName.trim();
      // Check if client already exists for this user
      const allUserClients = await db
        .select({ id: clients.id, name: clients.name })
        .from(clients)
        .where(eq(clients.userId, inv.userId!));
      const existing = allUserClients.filter(c => c.name.trim().toLowerCase() === name.toLowerCase());

      let clientId: number;
      if (existing.length > 0) {
        clientId = existing[0].id;
      } else {
        const [newClient] = await db
          .insert(clients)
          .values({
            userId: inv.userId!,
            name,
            email: inv.clientEmail ?? null,
            phone: inv.clientPhone ?? null,
            address: inv.clientAddress ?? null,
          })
          .returning({ id: clients.id });
        clientId = newClient.id;
        created++;
      }

      // Update all matching invoices for this user+name
      const matchingIds = unlinked
        .filter(u => u.userId === inv.userId && u.clientName.trim().toLowerCase() === name.toLowerCase())
        .map(u => u.id);
      for (const invId of matchingIds) {
        await db.update(invoices).set({ clientId }).where(eq(invoices.id, invId));
      }
      linked++;
    }

    console.log(`[MIGRATION] Clients backfill complete: ${created} new clients created, ${linked} invoice groups linked.`);
  } catch (err) {
    console.error("[MIGRATION] Client backfill failed (non-fatal):", err);
  }
}

// Initialize Stripe with API key if available
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

// All uploads use memory storage — files are streamed to Supabase Storage
const memStorage = multer.memoryStorage();

// File filter to allow only PDF and DOCX files (invoices/receipts)
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedFileTypes = ['.pdf', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedFileTypes.includes(ext)) return cb(null, true);
  cb(new Error('Only PDF and DOCX files are allowed'));
};

// Receipt filter: PDF + common image types
const receiptFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = ['.pdf', '.jpg', '.jpeg', '.png', '.gif'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.includes(ext)) return cb(null, true);
  cb(new Error('Only PDF and image files (JPG, PNG, GIF) are allowed'));
};

const upload = multer({
  storage: memStorage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

const receiptUpload = multer({
  storage: memStorage,
  fileFilter: receiptFileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

const submissionAllowedExt = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.pdf', '.docx', '.doc', '.txt'];
const submissionUpload = multer({
  storage: memStorage,
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (submissionAllowedExt.includes(ext)) return cb(null, true);
    cb(new Error('Allowed file types: audio (mp3/wav/m4a/aac/ogg/flac), PDF, DOCX, DOC, TXT'));
  },
  limits: { fileSize: 20 * 1024 * 1024 }
});

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Neutralize spreadsheet formula injection by prefixing dangerous leading
// characters with a single quote before quoting/escaping the CSV field.
function csvSafeField(value: unknown): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // SEO: robots.txt
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain');
    res.send([
      'User-agent: *',
      'Allow: /',
      // Block all authenticated app routes
      'Disallow: /dashboard',
      'Disallow: /gigs',
      'Disallow: /expenses',
      'Disallow: /income',
      'Disallow: /reports',
      'Disallow: /contacts',
      'Disallow: /calendar',
      'Disallow: /band-roster',
      'Disallow: /profile',
      'Disallow: /subscription',
      'Disallow: /settings',
      'Disallow: /documents',
      // Block API and internal routes
      'Disallow: /api/',
      '',
      // Block AI training scrapers while allowing search & retrieval bots
      'User-agent: GPTBot',
      'Disallow: /',
      '',
      'User-agent: CCBot',
      'Disallow: /',
      '',
      'User-agent: anthropic-ai',
      'Disallow: /',
      '',
      `Sitemap: https://www.jamjarpro.com/sitemap.xml`,
    ].join('\n'));
  });

  // SEO: sitemap.xml — all public indexable pages with lastmod
  app.get('/sitemap.xml', (_req, res) => {
    const base = 'https://www.jamjarpro.com';
    const today = new Date().toISOString().split('T')[0];
    const pages = [
      { loc: '/',          priority: '1.0', changefreq: 'weekly',  lastmod: today },
      { loc: '/pricing',   priority: '0.8', changefreq: 'monthly', lastmod: today },
      { loc: '/login',     priority: '0.4', changefreq: 'yearly',  lastmod: '2024-01-01' },
      { loc: '/register',  priority: '0.4', changefreq: 'yearly',  lastmod: '2024-01-01' },
      { loc: '/privacy',   priority: '0.3', changefreq: 'yearly',  lastmod: '2024-01-01' },
      { loc: '/terms',     priority: '0.3', changefreq: 'yearly',  lastmod: '2024-01-01' },
    ];
    const items = pages.map(p =>
      `  <url>\n    <loc>${base}${p.loc}</loc>\n    <lastmod>${p.lastmod}</lastmod>\n    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`
    ).join('\n');
    res.type('application/xml');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>`);
  });

  // Set up authentication routes (keeping for backwards compatibility)
  setupAuth(app);

  // Stripe webhook endpoint - MUST be before body parser middleware
  app.post('/api/stripe-webhook', express.raw({ type: 'application/json' }), handleWebhook);

  // Add Supabase authentication middleware for all API routes
  app.use('/api', verifySupabaseToken);

  // Ledger Spine — transaction routes
  app.use('/api', transactionRoutes);

  // Initialise Supabase Storage buckets (non-blocking, logs any errors)
  initBuckets().catch(err => console.error('[SupabaseStorage] Bucket init error:', err));

  // Serve public downloads (e.g. checklist PDF) via Supabase public bucket
  app.get('/downloads/:filename', async (req, res) => {
    try {
      const publicUrl = await getPublicUrl('downloads', req.params.filename);
      res.redirect(302, publicUrl);
    } catch (err) {
      res.status(404).json({ error: 'File not found' });
    }
  });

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
      // Allowlist of fields that users may update via this endpoint.
      // Excludes system-managed fields (id, password, stripe*, subscription*,
      // googleCalendar*, createdAt, deletedAt, passwordReset*, googleId).
      const ALLOWED_FIELDS = new Set([
        "username", "email", "fullName", "profileImage", "phone", "bio",
        "genre", "website", "accountType", "taxId", "paymentEmail",
        "address", "city", "state", "zip", "country",
        "notificationPreferences", "bookingFormEnabled", "bookingFormMessage",
        "onboardingDismissed",
      ]);

      const updateData: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(req.body)) {
        if (ALLOWED_FIELDS.has(key)) {
          updateData[key] = value;
        }
      }

      // Validate username: allow letters, numbers, spaces, hyphens, underscores, and apostrophes
      if (updateData.username !== undefined) {
        const nameRegex = /^[a-zA-Z0-9 '_-]+$/;
        if (!nameRegex.test(updateData.username as string)) {
          return res.status(400).json({ error: "Name may only contain letters, numbers, spaces, hyphens, underscores, and apostrophes" });
        }
      }

      // Reject email changes that collide (case-insensitively) with another
      // account's email — prevents case-variant duplicate accounts and
      // squatting on another user's address.
      if (typeof updateData.email === "string") {
        const existing = await storage.getUserByEmail(updateData.email);
        if (existing && existing.id !== req.user.id) {
          return res.status(400).json({ error: "Email already registered" });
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

      // Validate clientId ownership if provided
      if (validatedData.clientId) {
        const linkedClient = await storage.getClientById(validatedData.clientId);
        if (!linkedClient || linkedClient.userId !== req.user.id) {
          return res.status(403).json({ error: "Invalid client" });
        }
      }

      // Auto-create or link a client record when venueName is provided
      let resolvedGigClientId = validatedData.clientId ?? null;
      if (!resolvedGigClientId && validatedData.venueName?.trim()) {
        try {
          const clientList = await storage.getClientsByUserId(req.user.id);
          const existingClient = clientList.find(
            (c) => c.name.trim().toLowerCase() === validatedData.venueName!.trim().toLowerCase()
          );
          if (existingClient) {
            resolvedGigClientId = existingClient.id;
          }
          // Note: We don't auto-create a client from a gig alone — venue ≠ contact
        } catch (clientErr) {
          console.warn("[GIG] Client lookup failed (non-fatal):", clientErr);
        }
      }

      // No conflicts, proceed with creating the gig
      const gig = await storage.createGig({ ...validatedData, clientId: resolvedGigClientId, userId: req.user.id });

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

      // Delete old invoice from Supabase if it exists
      if (gig.invoice && isSupabaseKey(gig.invoice)) {
        deleteFile(BUCKETS.invoices, gig.invoice).catch(err =>
          console.error('Error deleting old invoice from Supabase:', err)
        );
      }

      // Upload to Supabase Storage
      const ext = path.extname(req.file.originalname).toLowerCase();
      const key = `invoices/${req.user.id}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      await uploadFile(BUCKETS.invoices, key, req.file.buffer, req.file.mimetype);

      // Update the gig with the Supabase storage key
      const updatedGig = await storage.updateGig(id, { invoice: key });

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

  // Signed URL endpoint for gig invoice download
  app.get("/api/gigs/:id/invoice/download", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid gig ID" });
      const gig = await storage.getGigById(id);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);
      if (!gig.invoice) return res.status(404).json({ error: "No invoice found for this gig" });
      // Enforce key ownership: must start with invoices/{userId}/ or be a migrated key
      const key = gig.invoice;
      const ownerPrefix = `invoices/${req.user.id}/`;
      if (!key.startsWith(ownerPrefix) && !key.startsWith('/uploads/') && !key.startsWith('uploads/')) {
        return res.sendStatus(403);
      }
      const url = await createSignedUrl(BUCKETS.invoices, key, 3600);
      res.json({ url });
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

      // Delete from Supabase Storage
      if (isSupabaseKey(gig.invoice)) {
        await deleteFile(BUCKETS.invoices, gig.invoice);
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

  // Setlist file upload — stores in Supabase setlists bucket, returns key (not URL)
  const setlistUpload = multer({
    storage: multer.memoryStorage(),
    fileFilter: (_req, file, cb) => {
      const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.doc', '.docx', '.txt'];
      const ext = path.extname(file.originalname).toLowerCase();
      if (allowed.includes(ext)) return cb(null, true);
      cb(new Error('Only PDF, image, and document files are allowed for setlist uploads'));
    },
    limits: { fileSize: 10 * 1024 * 1024 },
  });

  app.post("/api/gigs/:id/setlist-files", setlistUpload.single('file'), async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: 'Invalid gig ID' });

    const gig = await storage.getGigById(gigId);
    if (!gig) return res.status(404).json({ error: 'Gig not found' });
    if (gig.userId !== req.user.id) return res.sendStatus(403);

    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const key = `setlists/${req.user.id}/${gigId}/${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
      await uploadFile('setlists', key, req.file.buffer, req.file.mimetype);
      const title = req.body.title || req.file.originalname;
      // Return key (not signed URL) — client persists key; use /url endpoint to open
      res.json({ title, key });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get a short-lived signed URL for a setlist file key (owner-only)
  app.post("/api/gigs/:id/setlist-files/url", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: 'Invalid gig ID' });

    const gig = await storage.getGigById(gigId);
    if (!gig) return res.status(404).json({ error: 'Gig not found' });
    if (gig.userId !== req.user.id) return res.sendStatus(403);

    const { key } = req.body;
    if (!key || typeof key !== 'string') return res.status(400).json({ error: 'key is required' });

    // Primary ownership check: key must be under setlists/{userId}/{gigId}/
    const expectedPrefix = `setlists/${req.user.id}/${gigId}/`;
    const newKeyOk = key.startsWith(expectedPrefix);

    // Fallback for migrated keys (setlists/migrated/...): verify the key actually
    // appears in a reference_links entry belonging to this gig
    let authorized = newKeyOk;
    if (!authorized && key.startsWith('setlists/migrated/')) {
      const { rows } = await pool.query<{ reference_links: string }>(
        `SELECT reference_links FROM gig_playlist WHERE gig_id = $1 AND reference_links IS NOT NULL`,
        [gigId]
      );
      for (const row of rows) {
        try {
          const links: Array<{ url?: string }> = JSON.parse(row.reference_links);
          if (links.some(l => l.url === key)) { authorized = true; break; }
        } catch { /* skip malformed rows */ }
      }
    }

    if (!authorized) {
      return res.status(403).json({ error: 'Key does not belong to this gig' });
    }

    try {
      const url = await createSignedUrl('setlists', key, 3600);
      res.json({ url });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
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
      const { invoice: _invoice, ...gigBodyWithoutInvoice } = req.body;
      const validatedData = insertGigSchema.parse(gigBodyWithoutInvoice);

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

      // Validate clientId ownership if provided
      if (validatedData.clientId) {
        const linkedClient = await storage.getClientById(validatedData.clientId);
        if (!linkedClient || linkedClient.userId !== req.user.id) {
          return res.status(403).json({ error: "Invalid client" });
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

  // Send a payment reminder email for a gig
  app.post("/api/gigs/:id/send-reminder", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid gig ID" });

    const gig = await storage.getGigById(id);
    if (!gig) return res.status(404).json({ error: "Gig not found" });
    if (gig.userId !== req.user.id) return res.sendStatus(403);

    if (!gig.venueEmail && !gig.venueContact) {
      return res.status(400).json({ error: "No client contact email found for this gig. Please add a venue email to the gig." });
    }

    const recipientEmail = gig.venueEmail;
    if (!recipientEmail) {
      return res.status(400).json({ error: "No venue email address found. Please add a venue email to the gig." });
    }

    const amount = gig.amount ? Number(gig.amount) : 0;
    const gigDate = new Date(gig.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const musicianName = req.user.fullName || req.user.username;
    const reminderCount = (gig.reminderCount || 0) + 1;
    const ordinal = reminderCount === 1 ? '1st' : reminderCount === 2 ? '2nd' : reminderCount === 3 ? '3rd' : `${reminderCount}th`;

    // Look up any invoice for this gig to get a payment link
    const gigInvoices = await storage.getInvoicesByGigId(id);
    const payableInvoice = gigInvoices.find(inv => inv.paymentToken && inv.status !== 'paid' && inv.status !== 'cancelled');
    // If invoice has a payment token use the online pay page; otherwise generate a token for the first unpaid invoice; else fall back to invoices page
    let paymentUrl: string;
    if (payableInvoice?.paymentToken) {
      paymentUrl = `https://www.jamjarpro.com/pay/${payableInvoice.paymentToken}`;
    } else if (payableInvoice) {
      const token = await storage.generatePaymentToken(payableInvoice.id);
      paymentUrl = `https://www.jamjarpro.com/pay/${token}`;
    } else {
      // No invoice yet — link to a mailto as a direct contact fallback
      const contactEmail = req.user.email || '';
      paymentUrl = `mailto:${contactEmail}?subject=${encodeURIComponent(`Re: Payment for ${gig.title}`)}&body=${encodeURIComponent(`Hi ${req.user.fullName || req.user.username},\n\nI'm writing regarding the outstanding payment for ${gig.title}.`)}`;
    }

    const subject = `Payment Reminder: ${gig.title} – ${gigDate}`;

    const isMailto = paymentUrl.startsWith('mailto:');
    const paymentButtonLabel = isMailto ? 'Reply to Discuss Payment' : `Pay Now — £${amount.toFixed(2)}`;

    const paymentButtonHtml = `<div style="text-align: center; margin: 24px 0;">
      <a href="${paymentUrl}" style="display: inline-block; background: #6d28d9; color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; font-weight: bold;">${paymentButtonLabel}</a>
    </div>`;

    const paymentTextLine = isMailto
      ? `\n\nTo discuss payment please reply to this email or contact ${musicianName} directly.\n`
      : `\n\nPay online: ${paymentUrl}\n`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
        <div style="background: #6d28d9; padding: 24px; border-radius: 8px 8px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 22px;">Payment Reminder</h1>
        </div>
        <div style="padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <p>Dear ${gig.venueContact || 'there'},</p>
          <p>This is a friendly ${ordinal} reminder regarding the outstanding payment for the following engagement:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr style="background: #f9fafb;">
              <td style="padding: 10px 14px; font-weight: bold; border: 1px solid #e5e7eb;">Event</td>
              <td style="padding: 10px 14px; border: 1px solid #e5e7eb;">${gig.title}</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; font-weight: bold; border: 1px solid #e5e7eb;">Date</td>
              <td style="padding: 10px 14px; border: 1px solid #e5e7eb;">${gigDate}</td>
            </tr>
            <tr style="background: #f9fafb;">
              <td style="padding: 10px 14px; font-weight: bold; border: 1px solid #e5e7eb;">Venue</td>
              <td style="padding: 10px 14px; border: 1px solid #e5e7eb;">${gig.venueName}</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; font-weight: bold; border: 1px solid #e5e7eb;">Amount Due</td>
              <td style="padding: 10px 14px; border: 1px solid #e5e7eb; color: #6d28d9; font-weight: bold;">£${amount.toFixed(2)}</td>
            </tr>
            ${gig.paymentStatus === 'deposit_paid' ? '<tr style="background: #f9fafb;"><td style="padding: 10px 14px; font-weight: bold; border: 1px solid #e5e7eb;">Status</td><td style="padding: 10px 14px; border: 1px solid #e5e7eb;">Deposit paid — balance outstanding</td></tr>' : ''}
          </table>
          ${paymentButtonHtml}
          <p>If you have already made payment, please disregard this message and accept my thanks.</p>
          <p>If you have any questions or need to discuss payment arrangements, please don't hesitate to get in touch.</p>
          <p>Kind regards,<br/><strong>${musicianName}</strong></p>
        </div>
        <p style="text-align: center; color: #9ca3af; font-size: 12px; margin-top: 16px;">Sent via JamJar Pro</p>
      </div>
    `;

    const text = `Payment Reminder: ${gig.title}\n\nDear ${gig.venueContact || 'there'},\n\nThis is a friendly ${ordinal} reminder regarding the outstanding payment for ${gig.title} on ${gigDate} at ${gig.venueName}.\n\nAmount due: £${amount.toFixed(2)}${gig.paymentStatus === 'deposit_paid' ? ' (balance after deposit)' : ''}${paymentTextLine}\nIf you have any questions, please get in touch.\n\nKind regards,\n${musicianName}\n\nSent via JamJar Pro`;

    try {
      const sent = await EmailService.sendEmail({ to: recipientEmail, subject, html, text });
      if (!sent) {
        return res.status(500).json({ error: "Failed to send email. Please try again." });
      }

      const now = new Date();
      const updatedGig = await storage.updateGigReminderInfo(id, now, reminderCount);

      await storage.createActivity({
        userId: req.user.id,
        action: "reminded",
        entityType: "gig",
        entityId: id,
        details: `Sent payment reminder #${reminderCount} for: ${gig.title}`
      });

      res.json({ success: true, lastReminderSentAt: now, reminderCount, gig: updatedGig });
    } catch (error) {
      console.error("[REMINDER] Error sending reminder:", error);
      const message = error instanceof Error ? error.message : "Failed to send reminder";
      res.status(500).json({ error: message });
    }
  });

  app.delete("/api/gigs/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid gig ID" });

    const gig = await storage.getGigById(id);
    if (!gig) return res.status(404).json({ error: "Gig not found" });
    if (gig.userId !== req.user.id) return res.sendStatus(403);

    // Delete associated invoice file from Supabase Storage
    if (gig.invoice && isSupabaseKey(gig.invoice)) {
      deleteFile(BUCKETS.invoices, gig.invoice).catch(err =>
        console.error('Error deleting gig invoice from Supabase:', err)
      );
    }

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

      const validatedData = insertGigMemberSchema.partial().parse(req.body);
      const member = await storage.updateGigMember(memberId, gigId, validatedData);
      if (!member) return res.status(404).json({ error: "Gig member not found" });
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

      const deleted = await storage.deleteGigMember(memberId, gigId);
      if (!deleted) return res.status(404).json({ error: "Gig member not found" });
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── Gig Member Payments ──────────────────────────────────────────────────

  // GET gig member payments
  app.get("/api/gigs/:id/member-payments", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });
    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);
      const payments = await storage.getGigMemberPayments(gigId);
      res.json(payments);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST add member payment to gig
  app.post("/api/gigs/:id/member-payments", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });
    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);
      const { insertGigMemberPaymentSchema } = await import("@shared/schema");
      const data = insertGigMemberPaymentSchema.parse(req.body);
      const payment = await storage.createGigMemberPayment(gigId, data);
      res.status(201).json(payment);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // PATCH update a gig member payment (mark paid/unpaid, change fee, etc.)
  app.patch("/api/gigs/:id/member-payments/:paymentId", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const gigId = parseInt(req.params.id);
    const paymentId = parseInt(req.params.paymentId);
    if (isNaN(gigId) || isNaN(paymentId)) return res.status(400).json({ error: "Invalid ID" });
    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);
      const payment = await storage.getGigMemberPaymentById(paymentId);
      if (!payment) return res.status(404).json({ error: "Payment not found" });
      if (payment.gigId !== gigId) return res.sendStatus(403);
      const updated = await storage.updateGigMemberPayment(paymentId, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // DELETE a gig member payment
  app.delete("/api/gigs/:id/member-payments/:paymentId", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const gigId = parseInt(req.params.id);
    const paymentId = parseInt(req.params.paymentId);
    if (isNaN(gigId) || isNaN(paymentId)) return res.status(400).json({ error: "Invalid ID" });
    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);
      const payment = await storage.getGigMemberPaymentById(paymentId);
      if (!payment) return res.status(404).json({ error: "Payment not found" });
      if (payment.gigId !== gigId) return res.sendStatus(403);
      await storage.deleteGigMemberPayment(paymentId);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET all gig member payments for user (across all gigs) — for dashboard/reporting
  app.get("/api/band-member-payments", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const userGigs = await storage.getGigsByUserId(req.user.id);
      const allPayments = await Promise.all(
        userGigs.map(async (g) => {
          const payments = await storage.getGigMemberPayments(g.id);
          const gigFee = Number(g.amount ?? 0);
          return payments.map(p => {
            const agreedFee = Number(p.agreedFee);
            const computedAmount = p.feeType === 'percentage'
              ? (gigFee * agreedFee) / 100
              : agreedFee;
            return { ...p, gigTitle: g.title, gigDate: g.date, computedAmount };
          });
        })
      );
      res.json(allPayments.flat());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── Payment Methods ────────────────────────────────────────────────────────

  app.get("/api/payment-methods", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const methods = await storage.getPaymentMethodsByUserId(req.user.id);
      res.json(methods);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/payment-methods", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const { insertPaymentMethodSchema } = await import("@shared/schema");
      const data = insertPaymentMethodSchema.parse(req.body);
      // If this is set as default, clear existing defaults first
      if (data.isDefault) {
        await storage.setDefaultPaymentMethod(req.user.id, -1);
      }
      const method = await storage.createPaymentMethod({ ...data, userId: req.user.id });
      res.status(201).json(method);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/payment-methods/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    try {
      const method = await storage.getPaymentMethodById(id);
      if (!method) return res.status(404).json({ error: "Payment method not found" });
      if (method.userId !== req.user.id) return res.sendStatus(403);
      if (req.body.isDefault) {
        await storage.setDefaultPaymentMethod(req.user.id, id);
      }
      const updated = await storage.updatePaymentMethod(id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/payment-methods/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    try {
      const method = await storage.getPaymentMethodById(id);
      if (!method) return res.status(404).json({ error: "Payment method not found" });
      if (method.userId !== req.user.id) return res.sendStatus(403);
      await storage.deletePaymentMethod(id);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── Band Member Roster ────────────────────────────────────────────────────

  // GET band member roster
  app.get("/api/band-members", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const members = await storage.getBandMembersByUserId(req.user.id);
      res.json(members);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST create band member
  app.post("/api/band-members", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const { insertBandMemberSchema } = await import("@shared/schema");
      const data = insertBandMemberSchema.parse(req.body);
      const member = await storage.createBandMember({ ...data, userId: req.user.id });
      res.status(201).json(member);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // PATCH update band member
  app.patch("/api/band-members/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    try {
      const member = await storage.getBandMemberById(id);
      if (!member) return res.status(404).json({ error: "Band member not found" });
      if (member.userId !== req.user.id) return res.sendStatus(403);
      const updated = await storage.updateBandMember(id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // DELETE band member
  app.delete("/api/band-members/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    try {
      const member = await storage.getBandMemberById(id);
      if (!member) return res.status(404).json({ error: "Band member not found" });
      if (member.userId !== req.user.id) return res.sendStatus(403);
      await storage.deleteBandMember(id);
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

      const gear = await storage.addGigGear(gigId, req.body);
      res.json(gear);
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

      const validatedData = insertGigGearSchema.partial().parse(req.body);
      const gear = await storage.updateGigGear(gearId, gigId, validatedData);
      if (!gear) return res.status(404).json({ error: "Gig gear not found" });
      res.json(gear);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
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

      const deleted = await storage.deleteGigGear(gearId, gigId);
      if (!deleted) return res.status(404).json({ error: "Gig gear not found" });
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Gig Service endpoints
  app.get("/api/gigs/:id/services", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });
    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);
      const services = await storage.getGigServices(gigId);
      res.json(services || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/gigs/:id/services", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const gigId = parseInt(req.params.id);
    if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });
    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);
      const gigService = await storage.addGigService(gigId, req.body);
      res.status(201).json(gigService);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/gigs/:gigId/services/:serviceId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const gigId = parseInt(req.params.gigId);
    const serviceId = parseInt(req.params.serviceId);
    if (isNaN(gigId) || isNaN(serviceId)) return res.status(400).json({ error: "Invalid ID" });
    try {
      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);
      await storage.removeGigService(gigId, serviceId);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Expenses endpoints
  app.get("/api/expenses", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const userExpenses = await storage.getExpensesByUserId(req.user.id);
    res.json(userExpenses);
  });

  app.get("/api/expenses/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const expense = await storage.getExpenseById(parseInt(req.params.id));
    if (!expense) return res.sendStatus(404);
    if (expense.userId !== req.user.id) return res.sendStatus(403);
    res.json(expense);
  });

  app.post("/api/expenses", receiptUpload.single('receipt'), async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      // Validate incoming data
      const validatedData = insertExpenseSchema.parse(req.body);

      // Add the user ID to the expense data
      const expenseData: typeof validatedData & { userId: number; receipt?: string } = {
        ...validatedData,
        userId: req.user.id,
      };

      // Upload receipt to Supabase Storage if present
      if (req.file) {
        const ext = path.extname(req.file.originalname).toLowerCase();
        const key = `receipts/${req.user.id}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        await uploadFile(BUCKETS.receipts, key, req.file.buffer, req.file.mimetype);
        expenseData.receipt = key;
      }

      // Create the expense
      const expense = await storage.createExpense(expenseData);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "expense",
        entityId: expense.id,
        details: `Logged expense: ${expense.title} (£${expense.amount})`
      });

      res.status(201).json(expense);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  // Dedicated receipt upload endpoint (used by receipt-uploader component)
  app.post("/api/expenses/:id/receipt", receiptUpload.single('receipt'), async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });
      const expense = await storage.getExpenseById(id);
      if (!expense) return res.status(404).json({ error: "Expense not found" });
      if (expense.userId !== req.user.id) return res.sendStatus(403);
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });

      // Delete old receipt from Supabase if it exists
      if (expense.receipt && isSupabaseKey(expense.receipt)) {
        deleteFile(BUCKETS.receipts, expense.receipt).catch(err =>
          console.error('Error deleting old receipt from Supabase:', err)
        );
      }

      const ext = path.extname(req.file.originalname).toLowerCase();
      const key = `receipts/${req.user.id}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      await uploadFile(BUCKETS.receipts, key, req.file.buffer, req.file.mimetype);

      const updatedExpense = await storage.updateExpense(id, { receipt: key });
      res.json({ ...updatedExpense, receipts: [key] });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete a specific receipt from an expense (optionally pass {key} in body to target a specific key)
  app.delete("/api/expenses/:id/receipt", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });
      const expense = await storage.getExpenseById(id);
      if (!expense) return res.status(404).json({ error: "Expense not found" });
      if (expense.userId !== req.user.id) return res.sendStatus(403);

      // Support optional body {key} for targeting a specific receipt key
      const requestedKey = typeof req.body?.key === 'string' ? req.body.key : null;
      if (requestedKey) {
        if (!requestedKey.startsWith(`receipts/${req.user.id}/`)) return res.sendStatus(403);
        await deleteFile(BUCKETS.receipts, requestedKey);
        // Only null out expense.receipt if it matches this key
        if (expense.receipt === requestedKey) {
          const updatedExpense = await storage.updateExpense(id, { receipt: null });
          return res.json(updatedExpense);
        }
        return res.json(expense);
      }

      if (!expense.receipt) return res.status(404).json({ error: "No receipt to delete" });
      if (isSupabaseKey(expense.receipt)) {
        await deleteFile(BUCKETS.receipts, expense.receipt);
      }
      const updatedExpense = await storage.updateExpense(id, { receipt: null });
      res.json(updatedExpense);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Signed URL for viewing a receipt (optionally pass ?key= to target a specific key)
  app.get("/api/expenses/:id/receipt/url", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });
      const expense = await storage.getExpenseById(id);
      if (!expense) return res.status(404).json({ error: "Expense not found" });
      if (expense.userId !== req.user.id) return res.sendStatus(403);

      // Support optional ?key= param for multi-receipt scenarios
      const requestedKey = typeof req.query.key === 'string' ? req.query.key : null;
      if (requestedKey) {
        // Ownership check: key must be under receipts/{userId}/
        if (!requestedKey.startsWith(`receipts/${req.user.id}/`)) {
          return res.sendStatus(403);
        }
        const url = await createSignedUrl(BUCKETS.receipts, requestedKey, 3600);
        return res.json({ url });
      }

      if (!expense.receipt) return res.status(404).json({ error: "No receipt found" });
      // Enforce key ownership: must start with receipts/{userId}/ or be a legacy /uploads/ path
      const storedKey = expense.receipt;
      const ownerReceiptPrefix = `receipts/${req.user.id}/`;
      if (!storedKey.startsWith(ownerReceiptPrefix) && !storedKey.startsWith('/uploads/') && !storedKey.startsWith('uploads/')) {
        return res.sendStatus(403);
      }
      const url = await createSignedUrl(BUCKETS.receipts, storedKey, 3600);
      res.json({ url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Signed URL for accessing a document file (owner, assigned manager, or roster artist for shared docs)
  app.get("/api/documents/:id/file", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid document ID" });
      const doc = await storage.getDocumentById(id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      const userId = req.user.id;

      const isOwner = doc.userId === userId;
      const isAssignedManager = doc.managerId === userId;

      let authorized = isOwner || isAssignedManager;

      // For shared documents, also allow artists explicitly on the document owner's roster
      if (!authorized && doc.isShared) {
        const { rows: rosterRows } = await pool.query<{ id: number }>(
          `SELECT id FROM manager_artists
           WHERE manager_id = $1 AND artist_id = $2
             AND invitation_status = 'accepted' AND is_active = true
           LIMIT 1`,
          [doc.userId, userId]
        );
        authorized = rosterRows.length > 0;
      }

      if (!authorized) return res.sendStatus(403);
      if (!doc.filePath) return res.status(404).json({ error: "No file found" });
      if (!isSupabaseKey(doc.filePath)) {
        return res.status(410).json({ error: "File stored on legacy disk; please re-upload" });
      }
      const url = await createSignedUrl(BUCKETS.documents, doc.filePath, 3600);
      res.json({ url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Document upload multer (accepts PDF, DOCX, DOC, TXT, images)
  const documentUpload = multer({
    storage: memStorage,
    fileFilter: (_req, file, cb) => {
      const allowed = ['.pdf', '.docx', '.doc', '.txt', '.jpg', '.jpeg', '.png'];
      const ext = path.extname(file.originalname).toLowerCase();
      if (allowed.includes(ext)) return cb(null, true);
      cb(new Error('Unsupported file type for document'));
    },
    limits: { fileSize: 20 * 1024 * 1024 },
  });

  // List documents for the authenticated user
  app.get("/api/documents", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const docs = await storage.getDocumentsByUserId(req.user.id);
      res.json(docs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Upload a new document (stores file to Supabase documents bucket)
  app.post("/api/documents", documentUpload.single('file'), async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const rand = Math.random().toString(36).slice(2, 8);
      const key = `documents/${req.user.id}/${Date.now()}-${rand}${ext}`;
      await uploadFile(BUCKETS.documents, key, req.file.buffer, req.file.mimetype);

      const doc = await storage.createDocument({
        userId: req.user.id,
        title: req.body.title || req.file.originalname,
        description: req.body.description || null,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        filePath: key,
        category: req.body.category || 'general',
        isShared: req.body.isShared === 'true' || req.body.isShared === true,
      });
      res.status(201).json(doc);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete a document and its Supabase storage object
  app.delete("/api/documents/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid document ID' });
    try {
      const doc = await storage.getDocumentById(id);
      if (!doc) return res.status(404).json({ error: 'Document not found' });
      if (doc.userId !== req.user.id) return res.sendStatus(403);
      if (doc.filePath && isSupabaseKey(doc.filePath)) {
        deleteFile(BUCKETS.documents, doc.filePath).catch(err =>
          console.error('Error deleting document from Supabase:', err)
        );
      }
      await storage.deleteDocument(id);
      res.sendStatus(204);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/expenses/:id", receiptUpload.single('receipt'), async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid expense ID" });

    const expense = await storage.getExpenseById(id);
    if (!expense) return res.status(404).json({ error: "Expense not found" });
    if (expense.userId !== req.user.id) return res.sendStatus(403);

    try {
      const { receipt: _receiptField, ...expenseBodyWithoutReceipt } = req.body;
      const validatedData = insertExpenseSchema.parse(expenseBodyWithoutReceipt);
      const updateData: typeof validatedData & { receipt?: string } = { ...validatedData };

      // Upload new receipt to Supabase and delete old one
      if (req.file) {
        if (expense.receipt && isSupabaseKey(expense.receipt)) {
          deleteFile(BUCKETS.receipts, expense.receipt).catch(err =>
            console.error('Error deleting old receipt from Supabase:', err)
          );
        }
        const ext = path.extname(req.file.originalname).toLowerCase();
        const key = `receipts/${req.user.id}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        await uploadFile(BUCKETS.receipts, key, req.file.buffer, req.file.mimetype);
        updateData.receipt = key;
      }

      const updatedExpense = await storage.updateExpense(id, updateData);

      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "expense",
        entityId: id,
        details: `Updated expense: ${updatedExpense.title} (£${updatedExpense.amount})`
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

    // Delete receipt from Supabase if it exists
    if (expense.receipt && isSupabaseKey(expense.receipt)) {
      deleteFile(BUCKETS.receipts, expense.receipt).catch(err =>
        console.error('Error deleting receipt from Supabase:', err)
      );
    }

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

  // Financial Stats endpoint
  app.get("/api/stats/financial", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const userId = req.user.id;
      const gigs = await storage.getGigsByUserId(userId);
      const expenses = await storage.getExpensesByUserId(userId);

      // Calculate total income (only from confirmed/completed gigs)
      const totalIncome = gigs
        .filter(gig => gig.status !== 'cancelled' && gig.status !== 'enquiry')
        .reduce((sum, gig) => sum + (parseFloat(gig.amount as string) || 0), 0);

      // Calculate pending income (gigs that are booked but not yet paid)
      const pendingIncome = gigs
        .filter(gig => 
          gig.status !== 'cancelled' && 
          gig.status !== 'enquiry' && 
          gig.paymentStatus !== 'paid'
        )
        .reduce((sum, gig) => sum + (parseFloat(gig.amount as string) || 0), 0);

      // Calculate total expenses
      const totalExpenses = expenses.reduce((sum, expense) => sum + (parseFloat(expense.amount as string) || 0), 0);

      res.json({
        totalIncome,
        pendingIncome,
        totalExpenses,
        netIncome: totalIncome - totalExpenses
      });
    } catch (error) {
      console.error("Error fetching financial stats:", error);
      res.status(500).json({ error: "Failed to fetch financial statistics" });
    }
  });

  // Invoices endpoints
  app.get("/api/invoices", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const userInvoices = await storage.getInvoicesByUserId(req.user.id);
    res.json(userInvoices);
  });

  app.get("/api/invoices/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const invoice = await storage.getInvoiceById(parseInt(req.params.id));
    if (!invoice) return res.sendStatus(404);
    if (invoice.userId !== req.user.id) return res.sendStatus(403);
    res.json(invoice);
  });

  app.post("/api/invoices", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const validatedData = insertInvoiceSchema.parse(req.body);
      const invoice = await storage.createInvoice({ ...validatedData, userId: req.user.id });
      
      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "invoice",
        entityId: invoice.id,
        details: `Created invoice: ${invoice.invoiceNumber}`
      });
      
      res.status(201).json(invoice);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  app.patch("/api/invoices/:id/status", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const { status } = req.body;
    
    const invoice = await storage.getInvoiceById(id);
    if (!invoice) return res.sendStatus(404);
    if (invoice.userId !== req.user.id) return res.sendStatus(403);
    
    try {
      const updatedInvoice = await storage.updateInvoice(id, { status });
      
      // Create activity entry
      await storage.createActivity({
        userId: req.user.id,
        action: "updated",
        entityType: "invoice",
        entityId: id,
        details: `Updated invoice ${invoice.invoiceNumber} status to ${status}`
      });
      
      res.json(updatedInvoice);
    } catch (error) {
      res.status(400).json({ error: "Failed to update invoice status" });
    }
  });

  // Services endpoints
  app.get("/api/services", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const userServices = await storage.getServicesByUserId(req.user.id);
    res.json(userServices);
  });

  app.post("/api/services", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const validatedData = insertServiceSchema.parse(req.body);
      const service = await storage.createService({ ...validatedData, userId: req.user.id });
      res.status(201).json(service);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  app.put("/api/services/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const service = await storage.getServiceById(id);
    if (!service) return res.sendStatus(404);
    if (service.userId !== req.user.id) return res.sendStatus(403);
    try {
      const validatedData = insertServiceSchema.parse(req.body);
      const updatedService = await storage.updateService(id, validatedData);
      res.json(updatedService);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  app.delete("/api/services/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const service = await storage.getServiceById(id);
    if (!service) return res.sendStatus(404);
    if (service.userId !== req.user.id) return res.sendStatus(403);
    await storage.deleteService(id);
    res.sendStatus(204);
  });

  // Subscription/Stripe Routes
  app.post("/api/create-checkout-session", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { priceId } = req.body;
    try {
      const session = await createCheckoutSession(req.user.id, priceId);
      res.json({ url: session.url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/create-portal-session", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const session = await createCustomerPortalSession(req.user.id);
      res.json({ url: session.url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Client Invoice Payment Routes (Public)
  app.get("/api/public/invoices/:token", async (req, res) => {
    try {
      const invoice = await getInvoiceByToken(req.params.token);
      if (!invoice) return res.status(404).json({ error: "Invoice not found" });
      res.json(invoice);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/public/invoices/:token/pay", async (req, res) => {
    try {
      const session = await createInvoicePaymentSession(req.params.token);
      res.json({ url: session.url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/public/invoices/:token/verify", async (req, res) => {
    const { sessionId } = req.query;
    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({ error: "Missing session ID" });
    }
    try {
      const result = await verifyInvoicePayment(req.params.token, sessionId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // iCal Export Routes
  app.get("/api/calendar/export", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const calendarContent = await generateICalFromGigs(req.user.id);

      res.setHeader('Content-Type', 'text/calendar');
      res.setHeader('Content-Disposition', 'attachment; filename=gigs.ics');
      res.send(calendarContent);
    } catch (error) {
      console.error("Error exporting calendar:", error);
      res.status(500).json({ error: "Failed to export calendar" });
    }
  });

  app.get("/api/calendar/export/:gigId", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const gigId = parseInt(req.params.gigId);
      if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const calendarContent = generateICalForSingleGig(gig);

      res.setHeader('Content-Type', 'text/calendar');
      res.setHeader('Content-Disposition', `attachment; filename=gig-${gigId}.ics`);
      res.send(calendarContent);
    } catch (error) {
      console.error("Error exporting single gig calendar:", error);
      res.status(500).json({ error: "Failed to export gig to calendar" });
    }
  });

  // iCal Import Routes
  app.post("/api/calendar/import", upload.single('calendarFile'), async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    try {
      const fileContent = req.file.buffer.toString('utf-8');
      const createdGigs = await processICalFile(fileContent, req.user.id);

      res.json({
        message: `Imported ${createdGigs.length} gigs`,
        count: createdGigs.length
      });
    } catch (error) {
      console.error("Error importing calendar:", error);
      res.status(500).json({ error: "Failed to import calendar" });
    }
  });

  // Google Calendar Integration Routes
  app.get("/api/calendar/google/auth", (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const authUrl = getAuthUrl();
    res.json({ url: authUrl });
  });

  app.post("/api/calendar/google/callback", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: "Code is required" });

    try {
      const tokens = await setCredentialsFromCode(code);
      await storage.updateUser(req.user.id, {
        googleCalendarToken: JSON.stringify(tokens),
        googleCalendarSyncEnabled: true
      });
      res.json({ success: true });
    } catch (error) {
      console.error("Error in Google Calendar callback:", error);
      res.status(500).json({ error: "Failed to authenticate with Google Calendar" });
    }
  });

  app.post("/api/calendar/google/sync", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (!req.user.googleCalendarSyncEnabled || !req.user.googleCalendarToken) {
      return res.status(400).json({ error: "Google Calendar sync is not enabled" });
    }

    try {
      const tokens = JSON.parse(req.user.googleCalendarToken);
      const gigs = await storage.getGigsByUserId(req.user.id);
      
      const result = await exportGigsToGoogleCalendar(tokens, gigs);
      res.json(result);
    } catch (error) {
      console.error("Error syncing with Google Calendar:", error);
      res.status(500).json({ error: "Failed to sync with Google Calendar" });
    }
  });

  app.post("/api/calendar/google/import", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (!req.user.googleCalendarSyncEnabled || !req.user.googleCalendarToken) {
      return res.status(400).json({ error: "Google Calendar sync is not enabled" });
    }

    try {
      const tokens = JSON.parse(req.user.googleCalendarToken);
      const events = await importEventsFromGoogleCalendar(tokens);
      
      // Filter out events that already exist
      const existingGigs = await storage.getGigsByUserId(req.user.id);
      const newEvents = events.filter(event => {
        const eventDate = new Date(event.date).toISOString().split('T')[0];
        return !existingGigs.some(gig => {
          const gigDate = new Date(gig.date).toISOString().split('T')[0];
          return gig.title === event.title && gigDate === eventDate;
        });
      });

      const createdGigs = await Promise.all(
        newEvents.map(event => 
          storage.createGig({
            ...event,
            userId: req.user!.id,
            status: 'booked',
            paymentStatus: 'not_paid'
          })
        )
      );

      res.json({
        message: `Imported ${createdGigs.length} events from Google Calendar`,
        count: createdGigs.length
      });
    } catch (error) {
      console.error("Error importing from Google Calendar:", error);
      res.status(500).json({ error: "Failed to import from Google Calendar" });
    }
  });

  app.get("/api/calendar/google/status", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    
    const isConnected = !!(req.user.googleCalendarSyncEnabled && req.user.googleCalendarToken);
    let isTokenValid = false;

    if (isConnected && req.user.googleCalendarToken) {
      try {
        const tokens = JSON.parse(req.user.googleCalendarToken);
        isTokenValid = await verifyTokens(tokens);
      } catch (e) {
        console.error("Error verifying Google tokens:", e);
      }
    }

    res.json({ 
      isConnected, 
      isTokenValid,
      syncEnabled: req.user.googleCalendarSyncEnabled 
    });
  });

  app.post("/api/calendar/google/disconnect", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    
    try {
      await storage.updateUser(req.user.id, {
        googleCalendarToken: null,
        googleCalendarSyncEnabled: false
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

      // Validate clientId ownership if provided
      if (invoiceData.clientId) {
        const linkedClient = await storage.getClientById(invoiceData.clientId);
        if (!linkedClient || linkedClient.userId !== req.user.id) {
          return res.status(403).json({ error: "Invalid client" });
        }
      }

      // Auto-create a client record if clientId is not set but clientName is provided
      let resolvedClientId = invoiceData.clientId ?? null;
      if (!resolvedClientId && invoiceData.clientName?.trim()) {
        try {
          const clientList = await storage.getClientsByUserId(req.user.id);
          const existingClient = clientList.find(
            (c) => c.name.trim().toLowerCase() === invoiceData.clientName.trim().toLowerCase()
          );
          if (existingClient) {
            resolvedClientId = existingClient.id;
          } else {
            const newClient = await storage.createClient({
              userId: req.user.id,
              name: invoiceData.clientName.trim(),
              email: invoiceData.clientEmail ?? null,
              phone: invoiceData.clientPhone ?? null,
              address: invoiceData.clientAddress ?? null,
            });
            resolvedClientId = newClient.id;
          }
        } catch (clientErr) {
          console.warn("[INVOICE] Auto-create client failed (non-fatal):", clientErr);
        }
      }

      const invoice = await storage.createInvoice({
        ...invoiceData,
        clientId: resolvedClientId,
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

      // Validate clientId ownership if provided
      if (updateData.clientId) {
        const linkedClient = await storage.getClientById(updateData.clientId);
        if (!linkedClient || linkedClient.userId !== req.user.id) {
          return res.status(403).json({ error: "Invalid client" });
        }
      }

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

  // ===== ADMIN GUARD =====
  // Helper: returns true only when the request comes from the configured admin account.
  // Set ADMIN_EMAIL in environment secrets to the email address of your admin account.
  // Uses the immutable `isAdmin` flag set once at account creation time — never
  // re-derived from the user's current (mutable, self-editable) email address.
  // This prevents a regular user from gaining admin access by registering with,
  // or changing their email to, the configured admin address.
  function isAdminUser(req: express.Request): boolean {
    if (!req.isAuthenticated()) return false;
    if (!process.env.ADMIN_EMAIL) return false;
    return (req.user as any).isAdmin === true;
  }

  // Who-am-I check — client uses this to decide whether to render admin UI.
  app.get("/api/admin/check", (req, res) => {
    res.json({ isAdmin: isAdminUser(req) });
  });

  // ===== ADMIN: WAITLIST ANALYTICS =====
  // Protected: requires authenticated admin session.
  // Future-proof: generic aggregate shape — safe to replicate for any waitlist-driven product.
  app.get("/api/admin/waitlist/analytics", async (req, res) => {
    if (!isAdminUser(req)) return res.sendStatus(403);
    try {
      const entries = await storage.getWaitlistEntries();

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(startOfToday);
      startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOf7Days = new Date(startOfToday);
      startOf7Days.setDate(startOf7Days.getDate() - 6);
      const startOf30Days = new Date(startOfToday);
      startOf30Days.setDate(startOf30Days.getDate() - 29);
      const startOf90Days = new Date(startOfToday);
      startOf90Days.setDate(startOf90Days.getDate() - 89);

      // Core counts
      const total = entries.length;
      const todayCount = entries.filter(e => new Date(e.createdAt) >= startOfToday).length;
      const weekCount = entries.filter(e => new Date(e.createdAt) >= startOfWeek).length;
      const monthCount = entries.filter(e => new Date(e.createdAt) >= startOfMonth).length;

      // Growth: compare last 30 days vs prior 30 days
      const last30 = entries.filter(e => new Date(e.createdAt) >= startOf30Days).length;
      const prior30Start = new Date(startOf30Days);
      prior30Start.setDate(prior30Start.getDate() - 30);
      const prior30 = entries.filter(e => {
        const d = new Date(e.createdAt);
        return d >= prior30Start && d < startOf30Days;
      }).length;
      const growthPct = prior30 === 0 ? (last30 > 0 ? 100 : 0) : Math.round(((last30 - prior30) / prior30) * 100);

      // Signups over time — last 90 days, one bucket per day
      const dayMap: Record<string, number> = {};
      for (let i = 89; i >= 0; i--) {
        const d = new Date(startOfToday);
        d.setDate(d.getDate() - i);
        dayMap[d.toISOString().slice(0, 10)] = 0;
      }
      entries.forEach(e => {
        const key = new Date(e.createdAt).toISOString().slice(0, 10);
        if (key in dayMap) dayMap[key]++;
      });
      const signupsOverTime = Object.entries(dayMap).map(([date, count]) => ({ date, count }));

      // Cumulative total overlay
      let running = entries.filter(e => new Date(e.createdAt) < startOf90Days).length;
      const signupsWithCumulative = signupsOverTime.map(row => {
        running += row.count;
        return { ...row, cumulative: running };
      });

      // Role breakdown
      const roleMap: Record<string, number> = {};
      entries.forEach(e => { roleMap[e.role] = (roleMap[e.role] || 0) + 1; });
      const byRole = Object.entries(roleMap)
        .map(([role, count]) => ({ role, count }))
        .sort((a, b) => b.count - a.count);

      // Source breakdown
      const sourceMap: Record<string, number> = {};
      entries.forEach(e => {
        const s = e.source || "direct";
        sourceMap[s] = (sourceMap[s] || 0) + 1;
      });
      const bySource = Object.entries(sourceMap)
        .map(([source, count]) => ({ source, count }))
        .sort((a, b) => b.count - a.count);

      // Top referrers (entries with at least 1 referral)
      const topReferrers = entries
        .filter(e => (e.referralCount ?? 0) > 0)
        .sort((a, b) => (b.referralCount ?? 0) - (a.referralCount ?? 0))
        .slice(0, 10)
        .map(e => ({
          id: e.id,
          maskedEmail: e.email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '*'.repeat(Math.max(1, b.length)) + c),
          role: e.role,
          referralCode: e.referralCode,
          referralCount: e.referralCount,
          joinedAt: e.createdAt,
        }));

      // Recent entries for table (masked emails for privacy)
      const recentEntries = [...entries]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map(e => ({
          id: e.id,
          email: e.email,
          maskedEmail: e.email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '*'.repeat(Math.max(1, b.length)) + c),
          role: e.role,
          source: e.source || "direct",
          referralCode: e.referralCode,
          referralCount: e.referralCount ?? 0,
          joinedAt: e.createdAt,
        }));

      res.json({
        summary: { total, todayCount, weekCount, monthCount, last30, prior30, growthPct },
        signupsOverTime: signupsWithCumulative,
        byRole,
        bySource,
        topReferrers,
        recentEntries,
      });
    } catch (error: any) {
      console.error("[ADMIN] Waitlist analytics error:", error);
      res.status(500).json({ error: error.message || "Failed to load analytics" });
    }
  });

  // Admin: export waitlist as CSV
  app.get("/api/admin/waitlist/export", async (req, res) => {
    if (!isAdminUser(req)) return res.sendStatus(403);
    try {
      const entries = await storage.getWaitlistEntries();
      const rows = [
        ["id", "email", "role", "source", "referral_code", "referral_count", "joined_at"].join(","),
        ...entries.map(e => [
          csvSafeField(e.id),
          csvSafeField(e.email),
          csvSafeField(e.role),
          csvSafeField(e.source || "direct"),
          csvSafeField(e.referralCode || ""),
          csvSafeField(e.referralCount ?? 0),
          csvSafeField(new Date(e.createdAt).toISOString()),
        ].join(","))
      ];
      const csv = rows.join("\n");
      const filename = `waitlist-export-${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(csv);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Locations endpoints
  app.get("/api/locations", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const locations = await storage.getLocationsByUserId(req.user.id);
    res.json(locations);
  });

  app.post("/api/locations", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const validatedData = insertLocationSchema.parse(req.body);
      const location = await storage.createLocation({ ...validatedData, userId: req.user.id });
      res.status(201).json(location);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  app.put("/api/locations/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const location = await storage.getLocationById(id);
    if (!location) return res.sendStatus(404);
    if (location.userId !== req.user.id) return res.sendStatus(403);
    try {
      const validatedData = insertLocationSchema.parse(req.body);
      const updatedLocation = await storage.updateLocation(id, validatedData);
      res.json(updatedLocation);
    } catch (error) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  app.delete("/api/locations/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const location = await storage.getLocationById(id);
    if (!location) return res.sendStatus(404);
    if (location.userId !== req.user.id) return res.sendStatus(403);
    await storage.deleteLocation(id);
    res.sendStatus(204);
  });

  // Tax calculation endpoint
  app.get("/api/tax/calculate", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const userId = req.user.id;
      const taxYear = req.query.taxYear as string || getCurrentTaxYear();
      
      const gigs = await storage.getGigsByUserId(userId);
      const expenses = await storage.getExpensesByUserId(userId);

      const income = gigs
        .filter(gig => gig.status !== 'cancelled' && gig.status !== 'enquiry' && isDateInTaxYear(new Date(gig.date), taxYear))
        .reduce((sum, gig) => sum + (parseFloat(gig.amount as string) || 0), 0);

      const deductibleExpenses = expenses
        .filter(exp => exp.taxDeductible && isDateInTaxYear(new Date(exp.date), taxYear))
        .reduce((sum, exp) => sum + (parseFloat(exp.amount as string) || 0), 0);

      const taxCalculation = calculateUKTax(income, deductibleExpenses, taxYear);
      const projection = projectAnnualTax(income, deductibleExpenses, taxYear);

      res.json({
        taxYear,
        income,
        expenses: deductibleExpenses,
        profit: income - deductibleExpenses,
        ...taxCalculation,
        projection
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/tax/years", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(getAllTaxYears());
  });


  // Public booking form routes (no auth required)
  // GET /api/book/:username - check if user accepts bookings
  app.get("/api/book/:username", async (req, res) => {
    try {
      const user = await storage.getUserByUsernameSlug(req.params.username);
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
      const user = await storage.getUserByUsernameSlug(req.params.username);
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
          html: `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>body{font-family:'Segoe UI',sans-serif;line-height:1.6;color:#333;margin:0;padding:0;background:#f8f9fa}.container{max-width:600px;margin:0 auto;background:#fff}.header{background:linear-gradient(135deg,#1f2937,#374151);color:#fff;padding:40px 30px;text-align:center}.content{padding:40px 30px}.detail{background:#f9fafb;border-left:4px solid #6366f1;padding:12px 16px;margin:8px 0;border-radius:4px}.footer{background:#f3f4f6;padding:20px;text-align:center;font-size:13px;color:#6b7280}</style></head><body><div class="container"><div class="header"><div style="font-size:24px;font-weight:bold;margin-bottom:8px">🎵 JamJar Pro</div><h1 style="margin:0;font-size:22px">Booking Enquiry Received!</h1></div><div class="content"><p>Hi <strong>${escapeHtml(validated.clientName)}</strong>,</p><p>Thank you for your booking enquiry! <strong>${escapeHtml(user.fullName || user.username)}</strong> has received your request and will be in touch soon.</p><h3 style="color:#1f2937">Your enquiry details:</h3><div class="detail"><strong>Event type:</strong> ${escapeHtml(validated.eventType)}</div><div class="detail"><strong>Preferred date:</strong> ${escapeHtml(validated.preferredDate)}</div><div class="detail"><strong>Venue:</strong> ${escapeHtml(validated.venue || "TBC")}</div><div class="detail"><strong>Budget:</strong> ${escapeHtml(validated.estimatedBudget || "Not specified")}</div>${validated.message ? `<div class="detail"><strong>Your message:</strong> ${escapeHtml(validated.message)}</div>` : ""}</div><div class="footer"><p>Powered by <a href="https://www.jamjarpro.com" style="color:#6366f1">JamJar Pro</a> — the musician's back office</p></div></div></body></html>`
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
            html: `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>body{font-family:'Segoe UI',sans-serif;line-height:1.6;color:#333;margin:0;padding:0;background:#f8f9fa}.container{max-width:600px;margin:0 auto;background:#fff}.header{background:linear-gradient(135deg,#1f2937,#374151);color:#fff;padding:40px 30px;text-align:center}.content{padding:40px 30px}.detail{background:#f9fafb;border-left:4px solid #6366f1;padding:12px 16px;margin:8px 0;border-radius:4px}.btn{display:inline-block;background:#6366f1;color:#fff!important;padding:14px 28px;text-decoration:none;border-radius:8px;margin:24px 0;font-weight:600}.footer{background:#f3f4f6;padding:20px;text-align:center;font-size:13px;color:#6b7280}</style></head><body><div class="container"><div class="header"><div style="font-size:24px;font-weight:bold;margin-bottom:8px">🎵 JamJar Pro</div><h1 style="margin:0;font-size:22px">New Booking Enquiry!</h1></div><div class="content"><p>Hi <strong>${escapeHtml(user.fullName || user.username)}</strong>,</p><p>You have a new booking enquiry from <strong>${escapeHtml(validated.clientName)}</strong>.</p><h3 style="color:#1f2937">Enquiry details:</h3><div class="detail"><strong>From:</strong> ${escapeHtml(validated.clientName)}</div><div class="detail"><strong>Email:</strong> ${escapeHtml(validated.clientEmail)}</div><div class="detail"><strong>Phone:</strong> ${escapeHtml(validated.clientPhone || "Not provided")}</div><div class="detail"><strong>Event type:</strong> ${escapeHtml(validated.eventType)}</div><div class="detail"><strong>Preferred date:</strong> ${escapeHtml(validated.preferredDate)}</div><div class="detail"><strong>Venue:</strong> ${escapeHtml(validated.venue || "TBC")}</div><div class="detail"><strong>Budget:</strong> ${escapeHtml(validated.estimatedBudget || "Not specified")}</div>${validated.message ? `<div class="detail"><strong>Message:</strong> ${escapeHtml(validated.message)}</div>` : ""}<div style="text-align:center"><a href="https://www.jamjarpro.com/gigs" class="btn">View in JamJar Pro</a></div><p>Good luck!</p></div><div class="footer"><p>Powered by <a href="https://www.jamjarpro.com" style="color:#6366f1">JamJar Pro</a> — the musician's back office</p></div></div></body></html>`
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

  // ========================
  // Mileage Log Routes
  // ========================

  // HMRC mileage allowance calculation helper
  function calculateHmrcAllowance(newMiles: number, existingMiles: number): number {
    const THRESHOLD = 10000;
    const HIGH_RATE = 0.45;
    const LOW_RATE = 0.25;

    let allowance = 0;
    const remainingInHighRate = Math.max(0, THRESHOLD - existingMiles);

    if (newMiles <= remainingInHighRate) {
      allowance = newMiles * HIGH_RATE;
    } else {
      allowance = remainingInHighRate * HIGH_RATE + (newMiles - remainingInHighRate) * LOW_RATE;
    }

    return Math.round(allowance * 100) / 100;
  }

  // Get mileage summary for current tax year
  app.get("/api/mileage/summary", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const taxYear = getCurrentTaxYear();
      const dateRange = getTaxYearDateRange(taxYear);
      const allLogs = await storage.getMileageLogsByUserId(req.user.id);

      const logsInYear = dateRange
        ? allLogs.filter(log => isDateInTaxYear(new Date(log.date), taxYear))
        : allLogs;

      const totalMiles = logsInYear.reduce((sum, log) => sum + parseFloat(log.distanceMiles as string), 0);
      const totalAllowance = logsInYear.reduce((sum, log) => sum + parseFloat(log.allowanceAmount as string), 0);
      const THRESHOLD = 10000;
      const milesRemaining = Math.max(0, THRESHOLD - totalMiles);
      const progressPercent = Math.min(100, (totalMiles / THRESHOLD) * 100);

      res.json({
        taxYear,
        totalMiles: Math.round(totalMiles * 10) / 10,
        totalAllowance: Math.round(totalAllowance * 100) / 100,
        milesRemaining: Math.round(milesRemaining * 10) / 10,
        progressPercent: Math.round(progressPercent),
        threshold: THRESHOLD,
        tripCount: logsInYear.length,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get all mileage logs for user
  app.get("/api/mileage", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const logs = await storage.getMileageLogsByUserId(req.user.id);
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get mileage logs for a specific gig
  app.get("/api/mileage/gig/:gigId", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const gigId = parseInt(req.params.gigId);
      if (isNaN(gigId)) return res.status(400).json({ error: "Invalid gig ID" });

      const gig = await storage.getGigById(gigId);
      if (!gig) return res.status(404).json({ error: "Gig not found" });
      if (gig.userId !== req.user.id) return res.sendStatus(403);

      const logs = await storage.getMileageLogsByGigId(gigId);
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create mileage log
  app.post("/api/mileage", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const validatedData = insertMileageLogSchema.parse(req.body);
      const distanceMiles = parseFloat(String(validatedData.distanceMiles));

      if (validatedData.gigId != null) {
        const gig = await storage.getGigById(validatedData.gigId);
        if (!gig) return res.status(404).json({ error: "Gig not found" });
        if (gig.userId !== req.user.id) return res.sendStatus(403);
      }

      // Get cumulative miles for the current tax year to calculate correct rate
      const taxYear = getCurrentTaxYear();
      const dateRange = getTaxYearDateRange(taxYear);
      const allLogs = await storage.getMileageLogsByUserId(req.user.id);
      const logsInYear = dateRange
        ? allLogs.filter(log => isDateInTaxYear(new Date(log.date), taxYear))
        : allLogs;
      const existingMiles = logsInYear.reduce((sum, log) => sum + parseFloat(String(log.distanceMiles)), 0);

      const allowanceAmount = calculateHmrcAllowance(distanceMiles, existingMiles);

      // Create a corresponding travel expense
      const expenseDate = validatedData.date;
      const gigId = validatedData.gigId ?? undefined;
      const expense = await storage.createExpense({
        userId: req.user.id,
        title: `Mileage: ${validatedData.origin} → ${validatedData.destination}`,
        amount: String(allowanceAmount),
        date: expenseDate,
        category: 'travel',
        gigId: gigId ?? null,
        notes: `${distanceMiles} miles at HMRC approved rate (${validatedData.purpose?.replace(/_/g, ' ')})`,
        taxDeductible: true,
      });

      const log = await storage.createMileageLog({
        ...validatedData,
        userId: req.user.id,
        allowanceAmount,
        expenseId: expense.id,
      });

      await storage.createActivity({
        userId: req.user.id,
        action: "created",
        entityType: "mileage_log",
        entityId: log.id,
        details: `Logged ${distanceMiles} miles from ${validatedData.origin} to ${validatedData.destination}`,
      });

      res.status(201).json({ log, expense });
    } catch (error: any) {
      const message = error instanceof Error ? error.message : "An error occurred";
      res.status(400).json({ error: message });
    }
  });

  // Delete mileage log
  app.delete("/api/mileage/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid mileage log ID" });

      const log = await storage.getMileageLogById(id);
      if (!log) return res.status(404).json({ error: "Mileage log not found" });
      if (log.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });

      // Delete the associated expense too
      if (log.expenseId) {
        await storage.deleteExpense(log.expenseId);
      }

      await storage.deleteMileageLog(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Scheduled auto-reminder job: runs every hour, sends reminders at 7/14/30 days overdue
  const REMINDER_INTERVALS_DAYS = [7, 14, 30];

  async function runAutoReminderJob() {
    try {
      const overdueGigs = await storage.getAllOverdueGigs();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (const gig of overdueGigs) {
        if (!gig.venueEmail) continue;

        const gigDate = new Date(gig.date);
        gigDate.setHours(0, 0, 0, 0);
        const daysOverdue = Math.floor((today.getTime() - gigDate.getTime()) / (1000 * 60 * 60 * 24));

        if (!REMINDER_INTERVALS_DAYS.includes(daysOverdue)) continue;

        const lastSent = gig.lastReminderSentAt ? new Date(gig.lastReminderSentAt) : null;
        if (lastSent) {
          const daysSinceLast = Math.floor((today.getTime() - lastSent.setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24));
          if (daysSinceLast < 1) continue;
        }

        const user = await storage.getUser(gig.userId);
        if (!user) continue;

        const amount = gig.amount ? Number(gig.amount) : 0;
        const gigDateStr = new Date(gig.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
        const musicianName = user.fullName || user.username;
        const reminderCount = (gig.reminderCount || 0) + 1;
        const ordinal = reminderCount === 1 ? '1st' : reminderCount === 2 ? '2nd' : reminderCount === 3 ? '3rd' : `${reminderCount}th`;
        const subject = `Payment Reminder: ${gig.title} – ${gigDateStr}`;

        // Look up invoice for payment link
        const autoGigInvoices = await storage.getInvoicesByGigId(gig.id);
        const autoPayableInvoice = autoGigInvoices.find(inv => inv.paymentToken && inv.status !== 'paid' && inv.status !== 'cancelled');
        let autoPaymentUrl: string;
        if (autoPayableInvoice?.paymentToken) {
          autoPaymentUrl = `https://www.jamjarpro.com/pay/${autoPayableInvoice.paymentToken}`;
        } else if (autoPayableInvoice) {
          const token = await storage.generatePaymentToken(autoPayableInvoice.id);
          autoPaymentUrl = `https://www.jamjarpro.com/pay/${token}`;
        } else {
          autoPaymentUrl = `mailto:${user.email}?subject=${encodeURIComponent(`Re: Payment for ${gig.title}`)}&body=${encodeURIComponent(`Hi ${musicianName},\n\nI'm writing regarding the outstanding payment for ${gig.title}.`)}`;
        }
        const autoIsMailto = autoPaymentUrl.startsWith('mailto:');
        const autoPaymentBtnLabel = autoIsMailto ? 'Reply to Discuss Payment' : `Pay Now — £${amount.toFixed(2)}`;
        const autoPaymentBtnHtml = `<div style="text-align: center; margin: 24px 0;"><a href="${autoPaymentUrl}" style="display: inline-block; background: #6d28d9; color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; font-weight: bold;">${autoPaymentBtnLabel}</a></div>`;
        const autoPaymentTextLine = autoIsMailto
          ? `\nTo discuss payment please contact ${musicianName} directly.\n`
          : `\nPay online: ${autoPaymentUrl}\n`;

        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
            <div style="background: #6d28d9; padding: 24px; border-radius: 8px 8px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 22px;">Payment Reminder</h1>
            </div>
            <div style="padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <p>Dear ${gig.venueContact || 'there'},</p>
              <p>This is a friendly ${ordinal} reminder (${daysOverdue} days overdue) regarding the outstanding payment for ${gig.title} on ${gigDateStr} at ${gig.venueName}.</p>
              <p style="font-size: 20px; color: #6d28d9; font-weight: bold;">Amount due: £${amount.toFixed(2)}</p>
              ${autoPaymentBtnHtml}
              <p>If you have any questions, please contact ${musicianName} directly.</p>
              <p>Kind regards,<br/><strong>${musicianName}</strong></p>
            </div>
            <p style="text-align: center; color: #9ca3af; font-size: 12px; margin-top: 16px;">Auto-sent via JamJar Pro</p>
          </div>
        `;

        const text = `Payment Reminder: ${gig.title}\n\nThis is a ${ordinal} reminder (${daysOverdue} days overdue). Amount due: £${amount.toFixed(2)}${autoPaymentTextLine}\nPlease contact ${musicianName} if you have any questions.`;

        try {
          const sent = await EmailService.sendEmail({ to: gig.venueEmail, subject, html, text });
          if (sent) {
            await storage.updateGigReminderInfo(gig.id, new Date(), reminderCount);
            console.log(`[AUTO-REMINDER] Sent reminder #${reminderCount} for gig ${gig.id} (${daysOverdue} days overdue) to ${gig.venueEmail}`);
          }
        } catch (emailErr) {
          console.error(`[AUTO-REMINDER] Failed to send reminder for gig ${gig.id}:`, emailErr);
        }
      }
    } catch (err) {
      console.error("[AUTO-REMINDER] Job failed:", err);
    }
  }

  // Run once on startup (after a short delay), then every hour
  setTimeout(() => runAutoReminderJob(), 60 * 1000);
  setInterval(() => runAutoReminderJob(), 60 * 60 * 1000);

  // ── Client / Contacts CRM routes ──────────────────────────────────────────

  app.get("/api/clients", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const allClients = await storage.getClientsByUserId(req.user.id);
      res.json(allClients);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/clients/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid client ID" });
    try {
      const client = await storage.getClientById(id);
      if (!client) return res.status(404).json({ error: "Client not found" });
      if (client.userId !== req.user.id) return res.sendStatus(403);
      res.json(client);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/clients/:id/history", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid client ID" });
    try {
      const client = await storage.getClientById(id);
      if (!client) return res.status(404).json({ error: "Client not found" });
      if (client.userId !== req.user.id) return res.sendStatus(403);

      const [allGigs, allInvoices] = await Promise.all([
        storage.getGigsByUserId(req.user.id),
        storage.getInvoicesByUserId(req.user.id),
      ]);

      const clientGigs = allGigs.filter(g => g.clientId === id);
      const clientInvoices = allInvoices.filter(inv => inv.clientId === id);

      res.json({ client, gigs: clientGigs, invoices: clientInvoices });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/clients", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const { insertClientSchema } = await import("@shared/schema");
      const data = insertClientSchema.parse(req.body);
      const client = await storage.createClient({ ...data, userId: req.user.id });
      res.status(201).json(client);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/clients/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid client ID" });
    try {
      const client = await storage.getClientById(id);
      if (!client) return res.status(404).json({ error: "Client not found" });
      if (client.userId !== req.user.id) return res.sendStatus(403);
      const { insertClientSchema } = await import("@shared/schema");
      const data = insertClientSchema.partial().parse(req.body);
      const updated = await storage.updateClient(id, data);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/clients/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid client ID" });
    try {
      const client = await storage.getClientById(id);
      if (!client) return res.status(404).json({ error: "Client not found" });
      if (client.userId !== req.user.id) return res.sendStatus(403);

      // Null out clientId FK on linked invoices and gigs (scoped by userId) to avoid FK constraint failures
      await db.update(invoices).set({ clientId: null }).where(and(eq(invoices.clientId, id), eq(invoices.userId, req.user.id)));
      await db.update(gigs).set({ clientId: null }).where(and(eq(gigs.clientId, id), eq(gigs.userId, req.user.id)));

      await storage.deleteClient(id);
      res.status(204).end();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── Quotes API ───────────────────────────────────────────────────────────

  // GET all quotes for the authenticated user
  app.get("/api/quotes", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      // Mark any sent quotes past validUntil as expired before returning
      await storage.markExpiredQuotes(req.user.id);
      const userQuotes = await storage.getQuotesByUserId(req.user.id);
      res.json(userQuotes);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET a single quote
  app.get("/api/quotes/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid quote ID" });
    try {
      const quote = await storage.getQuoteById(id);
      if (!quote) return res.status(404).json({ error: "Quote not found" });
      if (quote.userId !== req.user.id) return res.sendStatus(403);
      res.json(quote);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST create a new quote
  app.post("/api/quotes", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const data = insertQuoteSchema.parse(req.body);

      // Validate gigId and clientId belong to the authenticated user
      if (data.gigId) {
        const gig = await storage.getGigById(data.gigId);
        if (!gig || gig.userId !== req.user.id) {
          return res.status(403).json({ error: "Invalid gigId" });
        }
      }
      if (data.clientId) {
        const client = await storage.getClientById(data.clientId);
        if (!client || client.userId !== req.user.id) {
          return res.status(403).json({ error: "Invalid clientId" });
        }
      }

      // Generate quote number QT-YYYYMMDD-XXXXXX
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
      const rand = Math.floor(100000 + Math.random() * 900000);
      const quoteNumber = `QT-${dateStr}-${rand}`;

      const quote = await storage.createQuote({ ...data, userId: req.user.id, quoteNumber });
      res.status(201).json(quote);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // PATCH update a quote
  app.patch("/api/quotes/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid quote ID" });
    try {
      const quote = await storage.getQuoteById(id);
      if (!quote) return res.status(404).json({ error: "Quote not found" });
      if (quote.userId !== req.user.id) return res.sendStatus(403);

      const validation = insertQuoteSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0]?.message || "Invalid quote data" });
      }

      // Validate gigId/clientId ownership if they are being changed
      if (validation.data.gigId !== undefined && validation.data.gigId !== null) {
        const gig = await storage.getGigById(validation.data.gigId);
        if (!gig || gig.userId !== req.user.id) {
          return res.status(403).json({ error: "Invalid gigId" });
        }
      }
      if (validation.data.clientId !== undefined && validation.data.clientId !== null) {
        const client = await storage.getClientById(validation.data.clientId);
        if (!client || client.userId !== req.user.id) {
          return res.status(403).json({ error: "Invalid clientId" });
        }
      }

      const updated = await storage.updateQuote(id, validation.data);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // DELETE a quote
  app.delete("/api/quotes/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid quote ID" });
    try {
      const quote = await storage.getQuoteById(id);
      if (!quote) return res.status(404).json({ error: "Quote not found" });
      if (quote.userId !== req.user.id) return res.sendStatus(403);
      await storage.deleteQuote(id);
      res.status(204).end();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST send quote (generate public token + email client)
  app.post("/api/quotes/:id/send", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid quote ID" });
    try {
      const quote = await storage.getQuoteById(id);
      if (!quote) return res.status(404).json({ error: "Quote not found" });
      if (quote.userId !== req.user.id) return res.sendStatus(403);

      if (!["draft", "sent"].includes(quote.status)) {
        return res.status(400).json({ error: `Cannot send a quote with status '${quote.status}'` });
      }

      // Generate public token if not already set
      let token = quote.publicToken;
      if (!token) {
        const crypto = await import("crypto");
        token = crypto.randomBytes(24).toString("hex");
      }

      const updated = await storage.updateQuote(id, {
        publicToken: token,
        status: "sent",
        sentDate: new Date(),
      });

      const quoteLink = `${process.env.APP_URL || "https://jamjarpro.com"}/quote/${token}`;
      let emailSent = false;
      let emailFailed = false;

      // Send email if client has an email address
      if (quote.clientEmail) {
        const lineItems: QuoteLineItem[] = (() => { try { return JSON.parse(quote.lineItems || '[]') as QuoteLineItem[]; } catch { return []; } })();
        const itemsHtml = lineItems.map((li: QuoteLineItem) =>
          `<tr><td style="padding:6px 0;border-bottom:1px solid #f0f0f0;">${li.description}</td><td style="text-align:right;padding:6px 0;border-bottom:1px solid #f0f0f0;">${li.quantity} × £${Number(li.unitPrice).toFixed(2)}</td><td style="text-align:right;padding:6px 0;border-bottom:1px solid #f0f0f0;">£${Number(li.total).toFixed(2)}</td></tr>`
        ).join('');

        try {
          await EmailService.sendEmail({
            to: quote.clientEmail,
            subject: `Quote ${quote.quoteNumber} from ${req.user.fullName || req.user.username}`,
            text: `Hi ${quote.clientName},\n\nPlease find your quote below.\n\nQuote: ${quote.quoteNumber}\nTotal: £${Number(quote.totalAmount).toFixed(2)}\n\nView your quote online: ${quoteLink}\n\nThank you!`,
            html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
<h2 style="color:#1a1a1a;">Quote ${quote.quoteNumber}</h2>
<p>Hi ${quote.clientName},</p>
<p>Here is your quote from <strong>${req.user.fullName || req.user.username}</strong>.</p>
<table style="width:100%;border-collapse:collapse;margin:16px 0;">
<thead><tr style="background:#f7f7f7;"><th style="text-align:left;padding:8px 0;">Description</th><th style="text-align:right;padding:8px 0;">Qty/Rate</th><th style="text-align:right;padding:8px 0;">Amount</th></tr></thead>
<tbody>${itemsHtml}</tbody>
</table>
<p style="text-align:right;font-size:18px;"><strong>Total: £${Number(quote.totalAmount).toFixed(2)}</strong></p>
${quote.validUntil ? `<p style="color:#888;">Valid until: ${quote.validUntil}</p>` : ''}
<a href="${quoteLink}" style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;margin-top:16px;">View & Accept Quote</a>
<p style="color:#888;font-size:12px;margin-top:24px;">Powered by JamJar Pro</p>
</div>`,
          });
          emailSent = true;
        } catch (emailErr) {
          console.warn("[QUOTE] Email send failed (non-fatal):", emailErr);
          emailFailed = true;
        }
      }

      // Update linked gig status to quote_sent
      if (quote.gigId) {
        try {
          const gig = await storage.getGigById(quote.gigId);
          if (gig && gig.userId === req.user.id) {
            await storage.updateGig(quote.gigId, { status: "quote_sent" });
          }
        } catch (gigErr) {
          console.warn("[QUOTE] Gig status update failed (non-fatal):", gigErr);
        }
      }

      res.json({ ...updated, emailSent, emailFailed, noEmail: !quote.clientEmail, publicLink: quoteLink });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST convert quote to invoice (requires accepted status, no prior conversion)
  app.post("/api/quotes/:id/convert", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid quote ID" });
    try {
      const quote = await storage.getQuoteById(id);
      if (!quote) return res.status(404).json({ error: "Quote not found" });
      if (quote.userId !== req.user.id) return res.sendStatus(403);
      if (quote.status !== "accepted") {
        return res.status(400).json({ error: "Only accepted quotes can be converted to an invoice." });
      }
      if (quote.convertedInvoiceId) {
        return res.status(409).json({ error: "This quote already has an associated invoice." });
      }

      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
      const rand = Math.floor(100000 + Math.random() * 900000);
      const invoiceNumber = `INV-${dateStr}-${rand}`;

      const lineItems: QuoteLineItem[] = (() => {
        try { return JSON.parse(quote.lineItems || '[]') as QuoteLineItem[]; } catch { return []; }
      })();
      const notesFromItems = lineItems.map(li => `${li.description}: £${Number(li.total).toFixed(2)}`).join('\n');

      const invoice = await storage.createInvoice({
        userId: req.user.id,
        invoiceNumber,
        gigId: quote.gigId ?? null,
        clientId: quote.clientId ?? null,
        clientName: quote.clientName,
        clientEmail: quote.clientEmail ?? null,
        clientPhone: quote.clientPhone ?? null,
        clientAddress: quote.clientAddress ?? null,
        issueDate: now.toISOString().slice(0, 10),
        dueDate: new Date(now.getTime() + 30 * 86400000).toISOString().slice(0, 10),
        amount: Number(quote.subtotal),
        taxAmount: Number(quote.taxAmount),
        totalAmount: Number(quote.totalAmount),
        paymentTerms: "Net 30",
        notes: notesFromItems || quote.notes || null,
        status: "draft",
      } as Parameters<typeof storage.createInvoice>[0]);

      await storage.updateQuote(id, {
        status: "converted",
        convertedInvoiceId: invoice.id,
      });

      res.status(201).json({ invoice, quote: await storage.getQuoteById(id) });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── Public quote endpoint (no auth) ──────────────────────────────────────
  app.get("/api/public/quote/:token", async (req, res) => {
    try {
      let quote = await storage.getQuoteByToken(req.params.token);
      if (!quote) return res.status(404).json({ error: "Quote not found" });

      // Proactively mark expired if validUntil has passed and quote is still sent
      if (quote.status === "sent" && quote.validUntil) {
        const expiry = new Date(quote.validUntil);
        expiry.setHours(23, 59, 59, 999);
        if (expiry < new Date()) {
          quote = await storage.updateQuote(quote.id, { status: "expired" });
        }
      }

      // Fetch musician name
      const musician = await storage.getUser(quote.userId);

      res.json({
        quoteNumber: quote.quoteNumber,
        title: quote.title,
        clientName: quote.clientName,
        lineItems: quote.lineItems,
        subtotal: quote.subtotal,
        taxAmount: quote.taxAmount,
        totalAmount: quote.totalAmount,
        notes: quote.notes,
        validUntil: quote.validUntil,
        status: quote.status,
        sentDate: quote.sentDate,
        businessName: musician?.fullName || musician?.username || "JamJar Pro",
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST accept/decline quote (public, no auth)
  app.post("/api/public/quote/:token/respond", async (req, res) => {
    try {
      const quote = await storage.getQuoteByToken(req.params.token);
      if (!quote) return res.status(404).json({ error: "Quote not found" });

      const { action } = req.body; // 'accepted' | 'declined'
      if (!['accepted', 'declined'].includes(action)) {
        return res.status(400).json({ error: "action must be 'accepted' or 'declined'" });
      }

      // Only sent quotes can be responded to
      if (quote.status !== 'sent') {
        const statusMessages: Record<string, { code: number; message: string }> = {
          draft:     { code: 400, message: "This quote has not been sent yet." },
          accepted:  { code: 409, message: "This quote has already been accepted." },
          declined:  { code: 409, message: "This quote has already been declined." },
          expired:   { code: 410, message: "This quote has expired and can no longer be responded to." },
          converted: { code: 409, message: "This quote has already been converted to an invoice." },
        };
        const err = statusMessages[quote.status] ?? { code: 409, message: "This quote can no longer be responded to." };
        return res.status(err.code).json({ error: err.message });
      }

      // Check expiry
      if (quote.validUntil) {
        const expiry = new Date(quote.validUntil);
        expiry.setHours(23, 59, 59, 999);
        if (expiry < new Date()) {
          await storage.updateQuote(quote.id, { status: "expired" });
          return res.status(410).json({ error: "This quote has expired and can no longer be accepted." });
        }
      }

      const now = new Date();

      if (action === 'accepted') {
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
        const rand = Math.floor(100000 + Math.random() * 900000);
        const invoiceNumber = `INV-${dateStr}-${rand}`;
        const lineItems: QuoteLineItem[] = (() => {
          try { return JSON.parse(quote.lineItems || '[]') as QuoteLineItem[]; } catch { return []; }
        })();
        const notesFromItems = lineItems.map((li: QuoteLineItem) => `${li.description}: £${Number(li.total).toFixed(2)}`).join('\n');

        let result: { quote: { status: string }; invoiceId: number };
        try {
          result = await storage.acceptQuoteAtomically(quote.id, now, {
            userId: quote.userId,
            invoiceNumber,
            gigId: quote.gigId ?? null,
            clientId: quote.clientId ?? null,
            clientName: quote.clientName,
            clientEmail: quote.clientEmail ?? null,
            clientPhone: quote.clientPhone ?? null,
            clientAddress: quote.clientAddress ?? null,
            issueDate: now.toISOString().slice(0, 10),
            dueDate: new Date(now.getTime() + 30 * 86400000).toISOString().slice(0, 10),
            amount: Number(quote.subtotal),
            taxAmount: Number(quote.taxAmount),
            totalAmount: Number(quote.totalAmount),
            paymentTerms: "Net 30",
            notes: notesFromItems || quote.notes || null,
            status: "draft",
          } as Parameters<typeof storage.acceptQuoteAtomically>[2]);
        } catch (acceptErr: any) {
          if (acceptErr?.message === "ALREADY_RESPONDED") {
            const fresh = await storage.getQuoteById(quote.id);
            const statusMsg = fresh?.status === "accepted" ? "already been accepted"
              : fresh?.status === "declined" ? "already been declined"
              : fresh?.status === "expired" ? "expired"
              : "already been responded to";
            return res.status(409).json({ error: `This quote has ${statusMsg}.` });
          }
          throw acceptErr;
        }

        // Confirm the linked gig (non-fatal, outside transaction)
        // Verify gig belongs to quote owner before mutating (prevents cross-tenant IDOR)
        if (quote.gigId) {
          try {
            const gig = await storage.getGigById(quote.gigId);
            if (gig && gig.userId === quote.userId) {
              await storage.updateGig(quote.gigId, { status: "confirmed" });
            }
          } catch (gigErr) {
            console.warn("[QUOTE] Gig confirmation failed (non-fatal):", gigErr);
          }
        }

        return res.json({ status: result.quote.status, invoiceCreated: true });
      }

      // Declined — conditional update (WHERE status='sent') prevents overwriting an accepted state
      const declined = await storage.declineQuoteAtomically(quote.id, now);
      if (!declined) {
        return res.status(409).json({ error: "This quote has already been responded to." });
      }
      res.json({ status: declined.status });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── Notifications API ─────────────────────────────────────────────────────

  app.get("/api/notifications", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const items = await storage.getNotificationsByUserId(req.user.id);
      res.json(items);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/notifications/unread-count", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const count = await storage.getUnreadNotificationCount(req.user.id);
      res.json({ count });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.patch("/api/notifications/:id/read", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
      const result = await storage.markNotificationRead(id, req.user.id);
      if (!result) return res.status(404).json({ error: "Notification not found" });
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/notifications/mark-all-read", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      await storage.markAllNotificationsRead(req.user.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Content Submissions API ───────────────────────────────────────────────

  // Manager: get my submission link (creates token if missing)
  app.get("/api/manager/submission-link", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (req.user.subscriptionTier !== 'manager') {
      return res.status(403).json({ error: "Manager subscription required" });
    }
    try {
      const token = await storage.ensureSubmissionToken(req.user.id);
      const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol;
      const host = req.get('host');
      const url = `${proto}://${host}/submit/${token}`;
      res.json({ token, url });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Manager: regenerate submission link
  app.post("/api/manager/submission-link/regenerate", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (req.user.subscriptionTier !== 'manager') {
      return res.status(403).json({ error: "Manager subscription required" });
    }
    try {
      const token = await storage.regenerateSubmissionToken(req.user.id);
      const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol;
      const host = req.get('host');
      const url = `${proto}://${host}/submit/${token}`;
      res.json({ token, url });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Manager: list all submissions
  app.get("/api/manager/submissions", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (req.user.subscriptionTier !== 'manager') {
      return res.status(403).json({ error: "Manager subscription required" });
    }
    try {
      const items = await storage.getContentSubmissionsByManagerId(req.user.id);
      res.json(items);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Manager: update submission (status / notes)
  app.patch("/api/manager/submissions/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (req.user.subscriptionTier !== 'manager') {
      return res.status(403).json({ error: "Manager subscription required" });
    }
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
      const existing = await storage.getContentSubmissionById(id);
      if (!existing) return res.status(404).json({ error: "Submission not found" });
      if (existing.managerId !== req.user.id) return res.sendStatus(403);

      const parsed = updateContentSubmissionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.format() });
      }
      const updated = await storage.updateContentSubmission(id, parsed.data);
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Manager: delete a submission and its associated file from Supabase Storage
  app.delete("/api/manager/submissions/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (req.user.subscriptionTier !== 'manager') {
      return res.status(403).json({ error: "Manager subscription required" });
    }
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
      const existing = await storage.getContentSubmissionById(id);
      if (!existing) return res.status(404).json({ error: "Submission not found" });
      if (existing.managerId !== req.user.id) return res.sendStatus(403);

      // Delete the associated file from Supabase Storage if present
      if (existing.fileUrl && isSupabaseKey(existing.fileUrl)) {
        deleteFile(BUCKETS.submissions, existing.fileUrl).catch(err =>
          console.error('Error deleting submission file from Supabase:', err)
        );
      }

      await storage.deleteContentSubmission(id);
      res.sendStatus(204);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Manager: distribute submission to roster (sends in-app notifications)
  app.post("/api/manager/submissions/:id/distribute", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    if (req.user.subscriptionTier !== 'manager') {
      return res.status(403).json({ error: "Manager subscription required" });
    }
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
      const existing = await storage.getContentSubmissionById(id);
      if (!existing) return res.status(404).json({ error: "Submission not found" });
      if (existing.managerId !== req.user.id) return res.sendStatus(403);

      const updated = await storage.updateContentSubmission(id, {
        isDistributed: true,
        status: existing.status === 'pending' ? 'reviewed' : existing.status,
      });

      // Notify all active roster artists
      const roster = await storage.getManagedArtists(req.user.id);
      const activeRoster = roster.filter(r => r.invitationStatus === 'accepted' && r.isActive && r.artistId);
      const typeLabel = updated.type.charAt(0).toUpperCase() + updated.type.slice(1);
      await Promise.all(activeRoster.map(r =>
        storage.createNotification({
          userId: r.artistId!,
          title: `New ${typeLabel} shared in Hub`,
          content: `"${updated.title}" from ${updated.submitterName} is now available in your Shared Hub.`,
          type: 'submission',
          actionUrl: '/shared-hub',
        })
      ));

      res.json({ submission: updated, notified: activeRoster.length });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Roster artist: list active managers (for picking destination on a submission)
  app.get("/api/shared-hub/managers", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const managerLinks = await storage.getManagersForArtist(req.user.id);
      const active = managerLinks.filter(m => m.invitationStatus === 'accepted' && m.isActive);
      const items = await Promise.all(active.map(async m => {
        const u = await storage.getUser(m.managerId);
        return {
          managerId: m.managerId,
          name: u?.fullName || u?.username || 'Manager',
        };
      }));
      res.json(items);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Roster artist: submit content directly to one of their managers (authenticated)
  app.post("/api/shared-hub/submissions", submissionUpload.single('file'), async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const managerIdNum = parseInt(req.body.managerId, 10);
      if (Number.isNaN(managerIdNum)) {
        return res.status(400).json({ error: "managerId is required" });
      }

      // Verify the user is on this manager's roster
      const links = await storage.getManagersForArtist(req.user.id);
      const isLinked = links.some(m =>
        m.managerId === managerIdNum && m.invitationStatus === 'accepted' && m.isActive
      );
      if (!isLinked) {
        return res.status(403).json({ error: "You are not on this manager's roster" });
      }

      const parsed = insertContentSubmissionSchema.safeParse({
        submitterName: req.body.submitterName || req.user.fullName || req.user.username,
        submitterEmail: req.body.submitterEmail || req.user.email,
        type: req.body.type,
        title: req.body.title,
        description: req.body.description || null,
        linkUrl: req.body.linkUrl || null,
      });
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.format() });
      }
      if (!req.file && !parsed.data.linkUrl) {
        return res.status(400).json({ error: "Please provide either a file upload or a content URL" });
      }

      let fileUrl: string | null = null;
      if (req.file) {
        const ext = path.extname(req.file.originalname).toLowerCase();
        const key = `submissions/${managerIdNum}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        await uploadFile(BUCKETS.submissions, key, req.file.buffer, req.file.mimetype);
        fileUrl = key;
      }

      const submission = await storage.createContentSubmission({
        managerId: managerIdNum,
        submittedByUserId: req.user.id,
        submitterName: parsed.data.submitterName,
        submitterEmail: parsed.data.submitterEmail,
        type: parsed.data.type,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        linkUrl: parsed.data.linkUrl ?? null,
        fileUrl,
        fileName: req.file?.originalname ?? null,
        fileSize: req.file?.size ?? null,
      });

      // Notify the manager
      try {
        await storage.createNotification({
          userId: managerIdNum,
          title: `New ${parsed.data.type} submission`,
          content: `${parsed.data.submitterName} submitted "${parsed.data.title}"`,
          type: 'submission',
          actionUrl: '/manager/submissions',
        });
      } catch (notifErr) {
        console.warn('[SUBMISSION] Failed to create notification:', notifErr);
      }

      res.status(201).json({ id: submission.id, success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Roster artist: report whether they have any active manager (drives Shared Hub UI)
  app.get("/api/shared-hub/status", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const managerLinks = await storage.getManagersForArtist(req.user.id);
      const activeManagers = managerLinks.filter(m => m.invitationStatus === 'accepted' && m.isActive);
      res.json({ hasManager: activeManagers.length > 0, managerCount: activeManagers.length });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Roster artist: list distributed/approved submissions from their manager(s)
  app.get("/api/shared-hub/submissions", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    try {
      const managerLinks = await storage.getManagersForArtist(req.user.id);
      const activeManagers = managerLinks.filter(m => m.invitationStatus === 'accepted' && m.isActive);
      if (activeManagers.length === 0) return res.json([]);
      const lists = await Promise.all(
        activeManagers.map(m => storage.getContentSubmissionsForRoster(m.managerId))
      );
      const all = lists.flat().sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      res.json(all);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Public: get submission link metadata (manager name) — no auth
  app.get("/api/public/submit/:token", async (req, res) => {
    try {
      const user = await storage.getUserBySubmissionToken(req.params.token);
      if (!user) return res.status(404).json({ error: "Submission link not found" });
      res.json({
        managerName: user.fullName || user.username || "JamJar Pro Manager",
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Public: create submission via token (no auth) — supports file upload OR link
  app.post("/api/public/submit/:token", submissionUpload.single('file'), async (req, res) => {
    try {
      const user = await storage.getUserBySubmissionToken(req.params.token);
      if (!user) return res.status(404).json({ error: "Submission link not found" });

      const parsed = insertContentSubmissionSchema.safeParse({
        submitterName: req.body.submitterName,
        submitterEmail: req.body.submitterEmail,
        type: req.body.type,
        title: req.body.title,
        description: req.body.description || null,
        linkUrl: req.body.linkUrl || null,
      });
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.format() });
      }

      // Require either a file or a link
      if (!req.file && !parsed.data.linkUrl) {
        return res.status(400).json({ error: "Please provide either a file upload or a content URL" });
      }

      let fileUrl: string | null = null;
      if (req.file) {
        const ext = path.extname(req.file.originalname).toLowerCase();
        const key = `submissions/${user.id}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        await uploadFile(BUCKETS.submissions, key, req.file.buffer, req.file.mimetype);
        fileUrl = key;
      }

      const submission = await storage.createContentSubmission({
        managerId: user.id,
        submitterName: parsed.data.submitterName,
        submitterEmail: parsed.data.submitterEmail,
        type: parsed.data.type,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        linkUrl: parsed.data.linkUrl ?? null,
        fileUrl,
        fileName: req.file?.originalname ?? null,
        fileSize: req.file?.size ?? null,
      });

      // Notify the manager
      try {
        await storage.createNotification({
          userId: user.id,
          title: `New ${parsed.data.type} submission`,
          content: `${parsed.data.submitterName} submitted "${parsed.data.title}"`,
          type: 'submission',
          actionUrl: '/manager/submissions',
        });
      } catch (notifErr) {
        console.warn('[SUBMISSION] Failed to create notification:', notifErr);
      }

      res.status(201).json({ id: submission.id, success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Signed URL for manager to download a submission file
  app.get("/api/manager/submissions/:id/file", async (req, res) => {
    try {
      if (!req.user) return res.sendStatus(401);
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid submission ID" });
      const sub = await storage.getContentSubmissionById(id);
      if (!sub) return res.status(404).json({ error: "Submission not found" });
      if (sub.managerId !== req.user.id) return res.sendStatus(403);
      if (!sub.fileUrl) return res.status(404).json({ error: "No file attached" });
      const url = await createSignedUrl(BUCKETS.submissions, sub.fileUrl, 3600);
      res.json({ url });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Signed URL for roster artist to download a distributed submission file
  app.get("/api/shared-hub/submissions/:id/file", async (req, res) => {
    try {
      if (!req.user) return res.sendStatus(401);
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid submission ID" });
      const sub = await storage.getContentSubmissionById(id);
      if (!sub) return res.status(404).json({ error: "Submission not found" });
      if (!sub.isDistributed) return res.sendStatus(403);
      // Verify the requesting user is on this manager's roster
      const links = await storage.getManagersForArtist(req.user.id);
      const isLinked = links.some(m =>
        m.managerId === sub.managerId && m.invitationStatus === 'accepted' && m.isActive
      );
      if (!isLinked) return res.sendStatus(403);
      if (!sub.fileUrl) return res.status(404).json({ error: "No file attached" });
      const url = await createSignedUrl(BUCKETS.submissions, sub.fileUrl, 3600);
      res.json({ url });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Dev email preview (development only) ────────────────────────────────
  // Visit /dev/email-preview to browse all transactional email templates.
  if (process.env.NODE_ENV !== 'production') {
    const SAMPLE_REFERRAL_LINK = 'https://www.jamjarpro.com/waitlist?ref=DEMO123';
    const SAMPLE_CONFIRM_LINK  = 'https://www.jamjarpro.com/waitlist/confirmed?code=DEMO123';
    const SAMPLE_RESET_URL     = 'https://www.jamjarpro.com/reset-password?token=demo';
    const SAMPLE_PRO_CODE      = 'JJP-6M-DEMO';

    const TEMPLATES_DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'email-templates');
    const readStaticTemplate = (filename: string) => () => fs.readFileSync(path.join(TEMPLATES_DIR, filename), 'utf-8');

    const templates: Record<string, () => string> = {
      welcome:              () => EmailService.buildWelcomeHtml('artist'),
      'referral-confirm':   () => EmailService.buildReferralConfirmHtml(SAMPLE_REFERRAL_LINK, SAMPLE_CONFIRM_LINK),
      'referral-milestone': () => EmailService.buildReferralMilestoneHtml(SAMPLE_PRO_CODE),
      'password-reset':     () => EmailService.buildPasswordResetHtml(SAMPLE_RESET_URL),
      support:              () => EmailService.buildSupportHtml(),
      'broadcast-beta-welcome':      readStaticTemplate('beta-welcome.html'),
      'broadcast-feature-spotlight': readStaticTemplate('feature-spotlight.html'),
      'broadcast-we-heard-you':      readStaticTemplate('we-heard-you.html'),
      'broadcast-whats-coming-next': readStaticTemplate('whats-coming-next.html'),
    };

    // Individual template route
    app.get('/dev/email-preview/:name', (req, res) => {
      const fn = templates[req.params.name];
      if (!fn) return res.status(404).send('Unknown template');
      res.setHeader('Content-Type', 'text/html');
      res.send(fn());
    });

    // Index page listing all templates as iframes
    app.get('/dev/email-preview', (_req, res) => {
      const names = Object.keys(templates);
      const iframes = names.map(n => `
        <section>
          <h2 style="font:700 13px/1 Arial;text-transform:uppercase;letter-spacing:.1em;color:#666;margin:0 0 8px;">${n}</h2>
          <iframe src="/dev/email-preview/${n}" style="width:100%;height:700px;border:1px solid #ddd;border-radius:4px;" loading="lazy"></iframe>
        </section>`).join('');
      res.setHeader('Content-Type', 'text/html');
      res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>JJP Email Previews</title>
        <style>*{box-sizing:border-box}body{margin:0;padding:24px 32px;background:#f5f5f5;font-family:Arial,sans-serif}
        h1{font-size:16px;font-weight:700;text-transform:uppercase;letter-spacing:.15em;color:#111;margin:0 0 24px}
        section{margin-bottom:40px}</style></head>
        <body><h1>JamJar Pro — Email Template Previews</h1>${iframes}</body></html>`);
    });
  }

  // Run client backfill migration at startup (non-blocking)
  migrateClientsFromInvoices();

  // Run onboarding flag migration synchronously before serving traffic.
  // This ensures all pre-existing users are grandfathered before any
  // request can be handled, eliminating race conditions on new signups.
  await migrateOnboardingFlags();

  const httpServer = createServer(app);
  return httpServer;
}
