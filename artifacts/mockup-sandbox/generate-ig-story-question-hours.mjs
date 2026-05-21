import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXPORTS_DIR = path.join(__dirname, "public", "ads", "exports");
mkdirSync(EXPORTS_DIR, { recursive: true });

const W = 1080;
const H = 1920;

const CHROME_PATH =
  process.env.PUPPETEER_EXECUTABLE_PATH ||
  process.env.REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  undefined;

console.log("Launching browser…");
const browser = await puppeteer.launch({
  headless: true,
  ...(CHROME_PATH ? { executablePath: CHROME_PATH } : {}),
  args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--font-render-hinting=none"],
});

const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.goto("http://localhost:23636/__mockup/ads/ig-story-question-hours.html", {
  waitUntil: "networkidle0",
  timeout: 30000,
});
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 600));

const out = path.join(EXPORTS_DIR, "ig-story-question-hours-2.png");
await page.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: H } });

await browser.close();
console.log(`Done → ${out}`);
