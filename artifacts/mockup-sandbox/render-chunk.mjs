import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { existsSync, mkdirSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.MOCKUP_PORT || "23636";
const FPS = 30;
const W = 1080;
const H = 1920;
const START = parseInt(process.env.CHUNK_START || "0", 10);
const END = parseInt(process.env.CHUNK_END || "0", 10);
const KIND = process.env.CHUNK_KIND || "reel";
const URL =
  KIND === "cover"
    ? `http://localhost:${PORT}/__mockup/ads/ig-reel-cover.html`
    : `http://localhost:${PORT}/__mockup/ads/ig-reel.html`;

const VIDEOS_DIR = path.join(__dirname, "public", "videos");
const FRAMES_DIR = path.join(VIDEOS_DIR, "_frames-ig-reel");
const COVER_PATH = path.join(VIDEOS_DIR, "ig-reel-cover.png");
mkdirSync(FRAMES_DIR, { recursive: true });

const EXEC =
  process.env.PUPPETEER_EXECUTABLE_PATH ||
  process.env.REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE;

const browser = await puppeteer.launch({
  headless: true,
  executablePath: EXEC,
  args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--font-render-hinting=none"],
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.goto(URL, { waitUntil: "networkidle0", timeout: 30000 });
await page.evaluate(() => document.fonts.ready);

if (KIND === "cover") {
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: COVER_PATH, clip: { x: 0, y: 0, width: W, height: H } });
  console.log(`cover → ${COVER_PATH}`);
} else {
  await page.waitForFunction("window.READY === true", { timeout: 10000 });
  for (let i = START; i < END; i++) {
    const t = i / FPS;
    await page.evaluate((tt) => window.setTime(tt), t);
    const filename = String(i).padStart(5, "0") + ".jpg";
    await page.screenshot({ path: path.join(FRAMES_DIR, filename), type: "jpeg", quality: 92, clip: { x: 0, y: 0, width: W, height: H } });
  }
  console.log(`reel ${START}-${END - 1}`);
}
await browser.close();
process.exit(0);
