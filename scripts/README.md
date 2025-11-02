# Build Scripts

## copy-og-image.js

This script copies the Open Graph share image from `client/public/og-image.jpg` to the build output directory `dist/public/og-image.jpg`.

**Why it's needed:**
Vite's publicDir configuration in vite.config.ts cannot be modified (protected file), so static files in `client/public/` don't automatically get copied to the build output. This script ensures the social media share image is included in deployments.

**Usage:**
```bash
node scripts/copy-og-image.js
```

**When to run:**
- Before publishing/deploying the app
- After running `npm run build`
- Automatically included in the build process (if added to package.json postbuild)

**Note:** This is a temporary workaround. The proper solution would be to configure `publicDir: path.resolve(import.meta.dirname, "client/public")` in vite.config.ts, but that file is protected from edits.
