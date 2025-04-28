import { createClient } from '@supabase/supabase-js';

// Check for required environment variables
if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  console.error('Missing Supabase environment variables');
}

// Get Supabase URL and key
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

// Make sure the URL is properly formatted (should start with https://)
const formattedUrl = supabaseUrl?.startsWith('https://') 
  ? supabaseUrl 
  : supabaseUrl?.includes('://') 
    ? supabaseUrl 
    : `https://${supabaseUrl}`;

console.log('Supabase URL:', formattedUrl);

// Create a single supabase client for the entire app
export const supabase = createClient(
  formattedUrl || '',
  supabaseKey
);