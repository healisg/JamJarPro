import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.warn('[SupabaseStorage] Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
}

const formattedUrl = supabaseUrl?.startsWith('https://')
  ? supabaseUrl
  : supabaseUrl?.includes('://')
    ? supabaseUrl
    : `https://${supabaseUrl}`;

const supabaseAdmin = createClient(
  formattedUrl || '',
  serviceRoleKey || '',
  { auth: { persistSession: false }, realtime: { transport: ws as any } }
);

export const BUCKETS = {
  receipts: 'receipts',
  invoices: 'invoices',
  submissions: 'submissions',
  setlists: 'setlists',
  downloads: 'downloads',
  documents: 'documents',
} as const;

export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS];

async function ensureBucket(bucket: BucketName, isPublic = false) {
  const { data: existing } = await supabaseAdmin.storage.getBucket(bucket);
  if (!existing) {
    const { error } = await supabaseAdmin.storage.createBucket(bucket, {
      public: isPublic,
      fileSizeLimit: 20 * 1024 * 1024,
    });
    if (error) {
      console.error(`[SupabaseStorage] Failed to create bucket ${bucket}:`, error.message);
    } else {
      console.log(`[SupabaseStorage] Created bucket: ${bucket}`);
    }
  }
}

export async function initBuckets() {
  await Promise.all([
    ensureBucket('receipts', false),
    ensureBucket('invoices', false),
    ensureBucket('submissions', false),
    ensureBucket('setlists', false),
    ensureBucket('downloads', true),
    ensureBucket('documents', false),
  ]);
  await seedPublicDownloads();
}

async function seedPublicDownloads() {
  const fs = await import('fs');
  const path = await import('path');
  const CHECKLIST_KEY = 'musicians-tax-deduction-checklist.pdf';
  const localPath = path.join(process.cwd(), 'uploads', 'downloads', CHECKLIST_KEY);

  const { data: existing } = await supabaseAdmin.storage
    .from('downloads')
    .list('', { search: CHECKLIST_KEY });

  const alreadyUploaded = existing && existing.some(f => f.name === CHECKLIST_KEY);
  if (alreadyUploaded) return;

  if (!fs.existsSync(localPath)) {
    console.warn('[SupabaseStorage] Checklist PDF not found locally, skipping seed:', localPath);
    return;
  }

  const buffer = fs.readFileSync(localPath);
  const { error } = await supabaseAdmin.storage
    .from('downloads')
    .upload(CHECKLIST_KEY, buffer, { contentType: 'application/pdf', upsert: false });

  if (error) {
    console.error('[SupabaseStorage] Failed to seed checklist PDF:', error.message);
  } else {
    console.log('[SupabaseStorage] Seeded checklist PDF to downloads bucket');
  }
}

export async function uploadFile(
  bucket: BucketName,
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const { error } = await supabaseAdmin.storage
    .from(bucket)
    .upload(key, buffer, { contentType, upsert: true });

  if (error) {
    throw new Error(`[SupabaseStorage] Upload failed (${bucket}/${key}): ${error.message}`);
  }
  return key;
}

export async function createSignedUrl(
  bucket: BucketName,
  key: string,
  expiresInSeconds = 3600
): Promise<string> {
  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .createSignedUrl(key, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(`[SupabaseStorage] Signed URL failed (${bucket}/${key}): ${error?.message}`);
  }
  return data.signedUrl;
}

export async function getPublicUrl(bucket: BucketName, key: string): Promise<string> {
  const { data } = supabaseAdmin.storage.from(bucket).getPublicUrl(key);
  return data.publicUrl;
}

export async function deleteFile(bucket: BucketName, key: string): Promise<void> {
  const { error } = await supabaseAdmin.storage.from(bucket).remove([key]);
  if (error) {
    console.error(`[SupabaseStorage] Delete failed (${bucket}/${key}): ${error.message}`);
  }
}

export function isSupabaseKey(value: string | null | undefined): boolean {
  if (!value) return false;
  return !value.startsWith('/uploads/') && !value.startsWith('uploads/');
}
