import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Environment-specific database configuration
const isDevelopment = process.env.NODE_ENV === 'development';
const isProduction = process.env.NODE_ENV === 'production';

// Configure connection pooling based on environment
const poolConfig = {
  connectionString: process.env.DATABASE_URL,
  // Development: smaller pool, production: larger pool
  max: isDevelopment ? 5 : 20,
  min: isDevelopment ? 1 : 2,
  // Production uses connection pooling endpoint for better performance
  ...(isProduction && {
    connectionString: process.env.DATABASE_URL.replace('.us-east-2', '-pooler.us-east-2')
  })
};

console.log(`[DATABASE] Connecting to ${isDevelopment ? 'development' : 'production'} database`);
console.log(`[DATABASE] Pool config: max=${poolConfig.max}, min=${poolConfig.min}`);

export const pool = new Pool(poolConfig);
export const db = drizzle({ client: pool, schema });