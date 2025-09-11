# Deployment Guide

## Build Process for Production

This project has been configured to resolve the deployment build directory issue. Here's how the build process works:

### The Issue
The Vite configuration builds files to `dist/public/`, but the production server expects files in `server/public/`. The configuration files (`vite.config.ts` and `server/vite.ts`) are protected and cannot be modified.

### The Solution
1. **Run the standard build**: `npm run build` creates files in `dist/public/`
2. **Copy files to expected location**: Files are copied from `dist/public/` to `server/public/`

### Build Scripts Available

#### Option 1: Manual Build (Recommended for Deployment)
```bash
# Run this before deployment
./build-for-production.sh
```

#### Option 2: Step-by-step
```bash
npm run build
cp -r dist/public server/
```

### Verification
To test if the build setup is correct:
```bash
node test-production-setup.js
```

### What's Created
After running the build process:
- `server/public/index.html` - Main HTML file
- `server/public/assets/` - CSS, JS, and other assets
- All files the production server needs to serve the application

### For Future Deployments
Always run `./build-for-production.sh` before deploying to ensure the production server can find all necessary files.

### Files Created to Fix the Issue
- `build-for-production.sh` - Automated build script
- `test-production-setup.js` - Verification script
- This `DEPLOYMENT.md` - Documentation