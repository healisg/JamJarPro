
# Database Setup Guide

## Overview
JamJar Pro uses separate PostgreSQL databases for development and production environments using Neon Database.

## Environment Configuration

### Development Database
- Used for local development and testing
- Smaller connection pool (max 5 connections)
- Separate data from production
- Safe for experimentation

### Production Database
- Used for live application
- Larger connection pool (max 20 connections)
- Uses Neon's connection pooler for better performance
- Critical data - handle with care

## Setup Instructions

### 1. Create Databases in Replit
1. Open a new tab and type "Database"
2. Create two separate PostgreSQL databases:
   - One for development
   - One for production

### 2. Configure Environment Files
1. Update `.env.development` with your development database URL
2. Update `.env.production` with your production database URL
3. Ensure each environment has appropriate API keys

### 3. Run Database Setup
```bash
# Setup development database
npm run db:setup:dev

# Setup production database  
npm run db:setup:prod

# Setup both databases
npm run db:setup:both
```

### 4. Running Migrations
```bash
# Development migrations
npm run db:migrate:dev

# Production migrations
npm run db:migrate:prod
```

## Best Practices

1. **Never mix environments**: Always use the correct .env file for each environment
2. **Test migrations**: Always test schema changes in development first
3. **Backup production**: Before running production migrations, ensure backups are in place
4. **Environment isolation**: Keep development and production data completely separate
5. **Connection pooling**: Production uses Neon's pooler for better performance

## Monitoring

- Development: Use `npm run db:studio` to inspect database
- Production: Monitor through Neon dashboard and application logs
- Both environments log connection pool status on startup
