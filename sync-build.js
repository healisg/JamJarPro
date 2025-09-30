#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const source = path.join(__dirname, 'dist', 'public');
const destination = path.join(__dirname, 'server', 'public');

console.log('Syncing build files...');
console.log(`From: ${source}`);
console.log(`To: ${destination}`);

// Remove old files
if (fs.existsSync(destination)) {
  fs.rmSync(destination, { recursive: true, force: true });
}

// Copy new files
fs.cpSync(source, destination, { recursive: true });

console.log('✅ Build files synced successfully!');
