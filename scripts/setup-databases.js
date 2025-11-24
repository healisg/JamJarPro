
#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');

console.log('🗄️  Setting up JamJar Pro databases...\n');

// Function to run database migrations
function runMigrations(env) {
  console.log(`📊 Running migrations for ${env} environment...`);
  
  try {
    // Copy environment-specific .env file
    if (fs.existsSync(`.env.${env}`)) {
      fs.copyFileSync(`.env.${env}`, '.env');
      console.log(`✅ Loaded .env.${env} configuration`);
    }
    
    // Generate and run migrations
    execSync('npm run db:generate', { stdio: 'inherit' });
    execSync('npm run db:push', { stdio: 'inherit' });
    
    console.log(`✅ ${env} database setup complete!\n`);
  } catch (error) {
    console.error(`❌ Error setting up ${env} database:`, error.message);
    process.exit(1);
  }
}

// Setup based on command line argument
const environment = process.argv[2] || 'development';

if (environment === 'both') {
  runMigrations('development');
  runMigrations('production');
} else {
  runMigrations(environment);
}

console.log('🎉 Database setup complete!');
