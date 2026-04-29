/**
 * One-time migration script: uploads existing local files to Supabase Storage
 * and updates the database rows to point at the new keys.
 *
 * Run with: npx tsx scripts/migrate-files-to-supabase.ts
 *
 * The script is idempotent — rows that already hold a Supabase key (i.e. don't
 * start with /uploads/ or uploads/) are skipped. Local files are NOT deleted
 * automatically; keep the uploads/ tree until you have verified the migration.
 */

import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
// pg is a CommonJS module; in this ESM/tsx context named imports fail at runtime.
// Use default import + destructure for correct interop.
import pg from 'pg';
const { Pool } = pg;

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const databaseUrl = process.env.DATABASE_URL || '';

if (!supabaseUrl || !serviceRoleKey || !databaseUrl) {
  console.error('ERROR: Missing VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or DATABASE_URL');
  process.exit(1);
}

const formattedUrl = supabaseUrl.startsWith('https://') ? supabaseUrl : `https://${supabaseUrl}`;

const supabase = createClient(formattedUrl, serviceRoleKey, {
  auth: { persistSession: false },
});

const pool = new Pool({ connectionString: databaseUrl });

const BUCKETS = {
  receipts: 'receipts',
  invoices: 'invoices',
  submissions: 'submissions',
} as const;

function isLocalPath(value: string | null | undefined): boolean {
  if (!value) return false;
  return value.startsWith('/uploads/') || value.startsWith('uploads/');
}

function toAbsolutePath(dbValue: string): string {
  const relative = dbValue.startsWith('/') ? dbValue.slice(1) : dbValue;
  return path.join(process.cwd(), relative);
}

async function ensureBucket(bucket: string, isPublic = false) {
  const { data } = await supabase.storage.getBucket(bucket);
  if (!data) {
    const { error } = await supabase.storage.createBucket(bucket, {
      public: isPublic,
      fileSizeLimit: 20 * 1024 * 1024,
    });
    if (error) console.warn(`  [WARN] Could not create bucket ${bucket}: ${error.message}`);
    else console.log(`  [INFO] Created bucket: ${bucket}`);
  }
}

async function uploadToSupabase(
  bucket: string,
  key: string,
  localPath: string
): Promise<string | null> {
  if (!fs.existsSync(localPath)) {
    console.warn(`  [SKIP] Local file not found: ${localPath}`);
    return null;
  }
  const buffer = fs.readFileSync(localPath);
  const ext = path.extname(localPath).toLowerCase();
  const contentTypeMap: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.txt': 'text/plain',
  };
  const contentType = contentTypeMap[ext] || 'application/octet-stream';

  const { error } = await supabase.storage.from(bucket).upload(key, buffer, {
    contentType,
    upsert: true,
  });

  if (error) {
    console.error(`  [ERROR] Upload failed (${bucket}/${key}): ${error.message}`);
    return null;
  }
  return key;
}

async function migrateGigInvoices() {
  console.log('\n=== Migrating gig invoices ===');
  const { rows } = await pool.query<{ id: number; user_id: number; invoice: string }>(
    `SELECT id, user_id, invoice FROM gigs
     WHERE invoice IS NOT NULL
       AND (invoice LIKE '/uploads/%' OR invoice LIKE 'uploads/%')`
  );
  console.log(`  Found ${rows.length} rows to migrate`);
  let ok = 0, skipped = 0, failed = 0;

  for (const row of rows) {
    if (!isLocalPath(row.invoice)) {
      console.log(`  [SKIP] gig ${row.id}: already a Supabase key`);
      skipped++;
      continue;
    }
    const localPath = toAbsolutePath(row.invoice);
    const ext = path.extname(row.invoice).toLowerCase();
    const key = `invoices/${row.user_id}/${Date.now()}-${row.id}${ext}`;
    const result = await uploadToSupabase(BUCKETS.invoices, key, localPath);
    if (result) {
      await pool.query(`UPDATE gigs SET invoice = $1 WHERE id = $2`, [key, row.id]);
      console.log(`  [OK] gig ${row.id}: ${row.invoice} → ${key}`);
      ok++;
    } else {
      failed++;
    }
  }
  console.log(`  Done: ${ok} migrated, ${skipped} skipped, ${failed} failed`);
}

async function migrateExpenseReceipts() {
  console.log('\n=== Migrating expense receipts ===');
  const { rows } = await pool.query<{ id: number; user_id: number; receipt: string }>(
    `SELECT id, user_id, receipt FROM expenses
     WHERE receipt IS NOT NULL
       AND (receipt LIKE '/uploads/%' OR receipt LIKE 'uploads/%')`
  );
  console.log(`  Found ${rows.length} rows to migrate`);
  let ok = 0, skipped = 0, failed = 0;

  for (const row of rows) {
    if (!isLocalPath(row.receipt)) {
      console.log(`  [SKIP] expense ${row.id}: already a Supabase key`);
      skipped++;
      continue;
    }
    const localPath = toAbsolutePath(row.receipt);
    const ext = path.extname(row.receipt).toLowerCase();
    const key = `receipts/${row.user_id}/${Date.now()}-${row.id}${ext}`;
    const result = await uploadToSupabase(BUCKETS.receipts, key, localPath);
    if (result) {
      await pool.query(`UPDATE expenses SET receipt = $1 WHERE id = $2`, [key, row.id]);
      console.log(`  [OK] expense ${row.id}: ${row.receipt} → ${key}`);
      ok++;
    } else {
      failed++;
    }
  }
  console.log(`  Done: ${ok} migrated, ${skipped} skipped, ${failed} failed`);
}

async function migrateContentSubmissions() {
  console.log('\n=== Migrating content submissions ===');
  const { rows } = await pool.query<{ id: number; manager_id: number; file_url: string }>(
    `SELECT id, manager_id, file_url FROM content_submissions
     WHERE file_url IS NOT NULL
       AND (file_url LIKE '/uploads/%' OR file_url LIKE 'uploads/%')`
  );
  console.log(`  Found ${rows.length} rows to migrate`);
  let ok = 0, skipped = 0, failed = 0;

  for (const row of rows) {
    if (!isLocalPath(row.file_url)) {
      console.log(`  [SKIP] submission ${row.id}: already a Supabase key`);
      skipped++;
      continue;
    }
    const localPath = toAbsolutePath(row.file_url);
    const ext = path.extname(row.file_url).toLowerCase();
    const key = `submissions/${row.manager_id}/${Date.now()}-${row.id}${ext}`;
    const result = await uploadToSupabase(BUCKETS.submissions, key, localPath);
    if (result) {
      await pool.query(`UPDATE content_submissions SET file_url = $1 WHERE id = $2`, [key, row.id]);
      console.log(`  [OK] submission ${row.id}: ${row.file_url} → ${key}`);
      ok++;
    } else {
      failed++;
    }
  }
  console.log(`  Done: ${ok} migrated, ${skipped} skipped, ${failed} failed`);
}

async function migrateDocuments() {
  console.log('\n=== Migrating documents (file_path) ===');
  const { rows } = await pool.query<{ id: number; user_id: number; file_path: string; file_name: string; file_type: string }>(
    `SELECT id, user_id, file_path, file_name, file_type FROM documents
     WHERE file_path IS NOT NULL
       AND (file_path LIKE '/uploads/%' OR file_path LIKE 'uploads/%')`
  );
  console.log(`  Found ${rows.length} rows to migrate`);
  if (rows.length === 0) {
    console.log('  Nothing to do.');
    return;
  }
  let ok = 0, skipped = 0, failed = 0;

  for (const row of rows) {
    if (!isLocalPath(row.file_path)) {
      console.log(`  [SKIP] document ${row.id}: already a Supabase key`);
      skipped++;
      continue;
    }
    const localPath = toAbsolutePath(row.file_path);
    const ext = path.extname(row.file_path).toLowerCase();
    const safeName = (row.file_name || `doc-${row.id}`).replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `documents/${row.user_id}/${Date.now()}-${safeName}${ext}`;
    const result = await uploadToSupabase('documents', key, localPath);
    if (result) {
      await pool.query(`UPDATE documents SET file_path = $1 WHERE id = $2`, [key, row.id]);
      console.log(`  [OK] document ${row.id}: ${row.file_path} → ${key}`);
      ok++;
    } else {
      failed++;
    }
  }
  console.log(`  Done: ${ok} migrated, ${skipped} skipped, ${failed} failed`);
}

async function migrateSetlistFiles() {
  console.log('\n=== Migrating setlist reference_links (gig_playlist) ===');
  const { rows } = await pool.query<{ id: number; gig_id: number; reference_links: string }>(
    `SELECT id, gig_id, reference_links FROM gig_playlist
     WHERE reference_links IS NOT NULL AND reference_links != '[]' AND reference_links != 'null'`
  );

  let changed = 0;
  for (const row of rows) {
    let links: Array<{ title: string; url: string }>;
    try {
      links = typeof row.reference_links === 'string' ? JSON.parse(row.reference_links) : row.reference_links;
    } catch {
      continue;
    }

    let modified = false;
    // Process sequentially (not Promise.all) to avoid same-millisecond key collisions
    const updated: typeof links = [];
    for (let linkIdx = 0; linkIdx < links.length; linkIdx++) {
      const link = links[linkIdx];
      if (!link.url || !isLocalPath(link.url)) {
        updated.push(link);
        continue;
      }
      const localPath = toAbsolutePath(link.url);
      const ext = path.extname(link.url).toLowerCase();
      const rand = Math.random().toString(36).slice(2, 8);
      const key = `setlists/migrated/${Date.now()}-${row.id}-${linkIdx}-${rand}${ext}`;
      const result = await uploadToSupabase('setlists', key, localPath);
      if (result) {
        modified = true;
        console.log(`  [OK] playlist item ${row.id}[${linkIdx}]: ${link.url} → ${key}`);
        updated.push({ ...link, url: key });
      } else {
        updated.push(link);
      }
    }

    if (modified) {
      await pool.query(`UPDATE gig_playlist SET reference_links = $1 WHERE id = $2`, [JSON.stringify(updated), row.id]);
      changed++;
    }
  }
  console.log(`  Done: ${changed} playlist items updated`);
}

async function main() {
  console.log('=== JamJar file migration to Supabase Storage ===');
  console.log(`Supabase URL: ${formattedUrl}`);

  await ensureBucket(BUCKETS.receipts, false);
  await ensureBucket(BUCKETS.invoices, false);
  await ensureBucket(BUCKETS.submissions, false);
  await ensureBucket('documents', false);
  await ensureBucket('setlists', false);

  await migrateGigInvoices();
  await migrateExpenseReceipts();
  await migrateContentSubmissions();
  await migrateDocuments();
  await migrateSetlistFiles();

  console.log('\n=== Migration complete ===');
  console.log('NOTE: Local files in uploads/ have NOT been deleted.');
  console.log('Verify the migration in production before removing them.');

  await pool.end();
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
