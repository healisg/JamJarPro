import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync, chmodSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ADS_DIR = path.join(__dirname, "public", "ads");
const EXPORTS_DIR = path.join(ADS_DIR, "exports");
mkdirSync(EXPORTS_DIR, { recursive: true });

const TARGETS = [
  { html: "ig-story-teaser-1.html", png: "ig-story-teaser-1.png", width: 1080, height: 1920 },
  { html: "ig-story-teaser-2.html", png: "ig-story-teaser-2.png", width: 1080, height: 1920 },
];

const PORT = process.env.MOCKUP_PORT || "23636";
const EXEC =
  process.env.PUPPETEER_EXECUTABLE_PATH ||
  process.env.REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  "/home/runner/workspace/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome";

console.log("Launching browser…");
const browser = await puppeteer.launch({
  headless: true,
  executablePath: EXEC,
  args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--font-render-hinting=none"],
});

for (const t of TARGETS) {
  const fileUrl = `http://localhost:${PORT}/__mockup/ads/${t.html}`;
  const outputPath = path.join(EXPORTS_DIR, t.png);
  console.log(`Rendering ${t.html} (${t.width}x${t.height})…`);
  const page = await browser.newPage();
  await page.setViewport({ width: t.width, height: t.height, deviceScaleFactor: 1 });
  await page.goto(fileUrl, { waitUntil: "networkidle0", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: outputPath, clip: { x: 0, y: 0, width: t.width, height: t.height }, omitBackground: false });
  chmodSync(outputPath, 0o644);
  await page.close();
  console.log(`  → saved ${t.png}`);
}

await browser.close();
console.log(`\nExported ${TARGETS.length} PNGs to public/ads/exports/`);
