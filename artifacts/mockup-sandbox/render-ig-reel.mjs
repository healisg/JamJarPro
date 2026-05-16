import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { existsSync, mkdirSync, rmSync, chmodSync, readdirSync } from "fs";
import { execFileSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.MOCKUP_PORT || "23636";
const FPS = 30;
const W = 1080;
const H = 1920;
const REEL_URL = `http://localhost:${PORT}/__mockup/ads/ig-reel.html`;
const COVER_URL = `http://localhost:${PORT}/__mockup/ads/ig-reel-cover.html`;

const VIDEOS_DIR = path.join(__dirname, "public", "videos");
const FRAMES_DIR = path.join(VIDEOS_DIR, "_frames-ig-reel");
const AUDIO_PATH = path.join(VIDEOS_DIR, "audio", "jamjar-reel-bed.mp3");
const VIDEO_PATH = path.join(VIDEOS_DIR, "ig-reel.mp4");
const COVER_PATH = path.join(VIDEOS_DIR, "ig-reel-cover.png");

mkdirSync(VIDEOS_DIR, { recursive: true });
if (existsSync(FRAMES_DIR)) rmSync(FRAMES_DIR, { recursive: true, force: true });
mkdirSync(FRAMES_DIR, { recursive: true });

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

// 1) Cover PNG export (1080x1920 static)
{
  console.log("Rendering cover frame…");
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(COVER_URL, { waitUntil: "networkidle0", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: COVER_PATH, clip: { x: 0, y: 0, width: W, height: H } });
  chmodSync(COVER_PATH, 0o644);
  await page.close();
  console.log(`  → ${COVER_PATH}`);
}

// 2) Reel frame capture
console.log(`Rendering reel frames at ${FPS} fps (1080×1920)…`);
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.goto(REEL_URL, { waitUntil: "networkidle0", timeout: 30000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction("window.READY === true", { timeout: 10000 });
const duration = await page.evaluate(() => window.REEL_DURATION);
const totalFrames = Math.round(duration * FPS);
console.log(`  duration=${duration}s, totalFrames=${totalFrames}`);

const t0 = Date.now();
for (let i = 0; i < totalFrames; i++) {
  const t = i / FPS;
  await page.evaluate((tt) => window.setTime(tt), t);
  const filename = String(i).padStart(5, "0") + ".jpg";
  await page.screenshot({ path: path.join(FRAMES_DIR, filename), type: "jpeg", quality: 92, clip: { x: 0, y: 0, width: W, height: H } });
  if (i % 30 === 0) {
    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`  frame ${i + 1}/${totalFrames}  (${elapsed}s elapsed)`);
  }
}
await page.close();
await browser.close();
console.log(`  captured ${totalFrames} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

// 3) Assemble MP4 with ffmpeg — H.264 yuv420p, +faststart, mux AAC audio
console.log("Assembling MP4 (ffmpeg)…");
const hasAudio = existsSync(AUDIO_PATH);
const args = [
  "-y",
  "-framerate", String(FPS),
  "-i", path.join(FRAMES_DIR, "%05d.jpg"),
];
if (hasAudio) {
  args.push("-i", AUDIO_PATH);
}
args.push(
  "-t", String(duration),
  "-c:v", "libx264",
  "-preset", "medium",
  "-crf", "18",
  "-pix_fmt", "yuv420p",
  "-movflags", "+faststart",
);
if (hasAudio) {
  args.push(
    "-c:a", "aac",
    "-b:a", "192k",
    "-af", `afade=t=in:st=0:d=1.0,afade=t=out:st=${duration - 1.5}:d=1.5,volume=0.62`,
    "-shortest",
  );
}
args.push(VIDEO_PATH);
execFileSync("ffmpeg", args, { stdio: ["ignore", "ignore", "inherit"] });
chmodSync(VIDEO_PATH, 0o644);

console.log(`\nDone.`);
console.log(`  Video: ${VIDEO_PATH}`);
console.log(`  Cover: ${COVER_PATH}`);
if (!hasAudio) console.log(`  (no audio bed found at ${AUDIO_PATH})`);

// Optional: clean frames dir to save space
if (!process.env.KEEP_FRAMES) {
  rmSync(FRAMES_DIR, { recursive: true, force: true });
  console.log("  cleaned frames cache");
}
