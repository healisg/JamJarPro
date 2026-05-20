import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ADS_DIR = path.join(__dirname, "public", "ads");
const EXPORTS_DIR = path.join(ADS_DIR, "exports");

const WIDTH = 1640;
const HEIGHT = 859;

mkdirSync(EXPORTS_DIR, { recursive: true });

console.log("Launching browser…");
const CHROME_PATH =
  process.env.PUPPETEER_EXECUTABLE_PATH ||
  process.env.REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  undefined;

const browser = await puppeteer.launch({
  headless: true,
  ...(CHROME_PATH ? { executablePath: CHROME_PATH } : {}),
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--font-render-hinting=none",
  ],
});

const fileUrl = "http://localhost:23636/__mockup/ads/fb-cover.html";
const outputPath = path.join(EXPORTS_DIR, "ig-story-teaser-2.png");

console.log("Rendering fb-cover.html…");
const page = await browser.newPage();
await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
await page.goto(fileUrl, { waitUntil: "networkidle0", timeout: 30000 });

await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 500));

await page.screenshot({
  path: outputPath,
  clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
  omitBackground: false,
});

await page.close();
await browser.close();

console.log(`\nExported → public/ads/exports/ig-story-teaser-2.png (${WIDTH}×${HEIGHT}px)`);
