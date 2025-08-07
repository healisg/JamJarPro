#!/bin/bash
# Build script for production deployment
# This script builds the frontend and copies files to where the server expects them

echo "Building frontend..."
npm run build

echo "Copying build files to server directory..."
cp -r dist/public server/

echo "Build complete! Files are ready for production deployment."
echo "Built files location: server/public/"