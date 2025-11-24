import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourceFile = path.resolve(__dirname, '../client/public/og-image.jpg');
const destFile = path.resolve(__dirname, '../dist/public/og-image.jpg');

// Ensure destination directory exists
const destDir = path.dirname(destFile);
if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

// Copy the file
fs.copyFileSync(sourceFile, destFile);
console.log('✓ Copied og-image.jpg to build output');
