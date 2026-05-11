
#!/usr/bin/env node
/**
 * Database setup helper — runs Drizzle migrations against a target environment.
 *
 * Usage (via npm scripts in package.json):
 *   npm run db:setup:dev   — apply migrations to the development database
 *   npm run db:setup:prod  — apply migrations to the production database
 *   npm run db:setup:both  — apply migrations to both environments in sequence
 *
 * The script copies the matching .env.<environment> file to .env before running
 * drizzle-kit generate + push, so make sure those files are present.
 */

const { execSync } = require('child_process');
const fs = require('fs');

console.log('Setting up JamJar Pro databases...\n');

function runMigrations(env) {
  console.log(`Running migrations for ${env} environment...`);
  
  try {
    if (fs.existsSync(`.env.${env}`)) {
      fs.copyFileSync(`.env.${env}`, '.env');
      console.log(`Loaded .env.${env} configuration`);
    }
    
    execSync('npm run db:generate', { stdio: 'inherit' });
    execSync('npm run db:push', { stdio: 'inherit' });
    
    console.log(`${env} database setup complete!\n`);
  } catch (error) {
    console.error(`Error setting up ${env} database:`, error.message);
    process.exit(1);
  }
}

const environment = process.argv[2] || 'development';

if (environment === 'both') {
  runMigrations('development');
  runMigrations('production');
} else {
  runMigrations(environment);
}

console.log('Database setup complete!');
