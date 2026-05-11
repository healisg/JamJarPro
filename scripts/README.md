# Scripts

This directory contains utility scripts that support development and deployment of JamJar Pro.

## Active scripts

### `post-merge.sh`
Runs automatically after every task merge via the Replit post-merge system (configured in `.replit`).  
Installs npm dependencies to keep the app ready to run after new packages are added by any task.

### `setup-databases.js`
Helper for applying Drizzle migrations to a specific environment.  
Invoked via the `db:setup:*` scripts in `package.json`:

```
npm run db:setup:dev   # development database
npm run db:setup:prod  # production database
npm run db:setup:both  # both in sequence
```

Requires a matching `.env.<environment>` file to be present in the project root.

## Removed scripts (historical reference)

| Script | Reason removed |
|---|---|
| `add-end-time-column.sql` | One-time `ALTER TABLE` patch; `end_time` column is now part of the Drizzle schema in `shared/schema.ts` |
| `migrate-files-to-supabase.ts` | One-time migration to move local `uploads/` files to Supabase Storage; migration is complete |
| `generate-checklist-pdf.cjs` | Generated a local PDF to `uploads/downloads/`; not wired into any npm script and the local uploads directory is being phased out |
