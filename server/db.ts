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

// Configure connection pooling based on environment with better error handling
const poolConfig = {
  connectionString: process.env.DATABASE_URL,
  // Development: smaller pool, production: larger pool
  max: isDevelopment ? 5 : 20,
  min: isDevelopment ? 1 : 2,
  // Add connection timeout and idle settings for better reliability
  idleTimeoutMillis: 30000, // 30 seconds
  connectionTimeoutMillis: 5000, // 5 seconds
  // Production uses connection pooling endpoint for better performance
  ...(isProduction && {
    connectionString: process.env.DATABASE_URL.replace('.us-east-2', '-pooler.us-east-2')
  })
};

console.log(`[DATABASE] Connecting to ${isDevelopment ? 'development' : 'production'} database`);
console.log(`[DATABASE] Pool config: max=${poolConfig.max}, min=${poolConfig.min}`);

export const pool = new Pool(poolConfig);

// Add error handling for pool events
pool.on('error', (err) => {
  console.error('[DATABASE] Pool error:', err.message);
  console.error('[DATABASE] Pool error details:', err);
});

pool.on('connect', (client) => {
  console.log('[DATABASE] New client connected');
});

pool.on('remove', () => {
  console.log('[DATABASE] Client removed from pool');
});

export const db = drizzle({ client: pool, schema });

// Database operation wrapper with retry logic
export async function withDatabaseRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      // Log the error with attempt number
      console.error(`[DATABASE] Operation failed on attempt ${attempt}/${maxRetries}:`, lastError.message);
      
      // Check if it's a retryable error
      const isRetryable = isRetryableError(lastError);
      
      if (!isRetryable || attempt === maxRetries) {
        console.error(`[DATABASE] Operation failed permanently after ${attempt} attempts`);
        throw lastError;
      }
      
      // Wait before retrying
      console.log(`[DATABASE] Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      
      // Exponential backoff
      delay *= 2;
    }
  }
  
  throw lastError!;
}

// Helper function to determine if an error is retryable
function isRetryableError(error: Error): boolean {
  const errorMessage = error.message.toLowerCase();
  const errorCode = (error as any).code;
  
  // Connection-related error messages
  const retryableMessages = [
    'terminating connection due to administrator command',
    'connection terminated unexpectedly',
    'connection to server was lost',
    'server closed the connection unexpectedly',
    'connection refused',
    'timeout',
    'econnreset',
    'enotfound',
    'etimedout',
    'econnrefused',
    'epipe',
    'network error',
    'connection timeout',
    'connection reset',
    'connection closed',
    'connection aborted',
    'socket timeout',
    'pool timeout',
    'connect timeout',
    'query timeout',
    'client was closed and is not queryable',
    'client has encountered a connection error and is not queryable',
    'connection is closed',
    'cannot read property',
    'socket hang up'
  ];
  
  // PostgreSQL specific error codes that are retryable
  const retryablePostgresqlCodes = [
    '57P01', // admin_shutdown
    '57P02', // crash_shutdown
    '57P03', // cannot_connect_now
    '53300', // too_many_connections
    '53400', // configuration_limit_exceeded
    '08000', // connection_exception
    '08003', // connection_does_not_exist
    '08006', // connection_failure
    '08001', // sqlclient_unable_to_establish_sqlconnection
    '08004', // sqlserver_rejected_establishment_of_sqlconnection
    '08007', // transaction_resolution_unknown
    '08P01', // protocol_violation
    '25006', // read_only_sql_transaction
    '40001', // serialization_failure
    '40P01', // deadlock_detected
    '55P03', // lock_not_available
    '54000', // program_limit_exceeded
    '53000', // insufficient_resources
    '53100', // disk_full
    '53200', // out_of_memory
    'ECONNRESET',
    'ENOTFOUND',
    'ETIMEDOUT',
    'ECONNREFUSED',
    'EPIPE'
  ];
  
  // Check error codes first
  if (errorCode && retryablePostgresqlCodes.includes(errorCode)) {
    return true;
  }
  
  // Check error messages
  return retryableMessages.some(msg => errorMessage.includes(msg));
}