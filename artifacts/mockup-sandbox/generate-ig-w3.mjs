import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync, chmodSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ADS_DIR = path.join(__dirname, "public", "ads");
const EXPORTS_DIR = path.join(ADS_DIR, "exports");
mkdirSync(EXPORTS_DIR, { recursive: true });

const TARGETS = [
  { html: "jjp-ig-w3-d1-slide1.html",  png: "JJP_IG_W3_D1_slide1_v1.png",   width: 1080, height: 1080 },
  { html: "jjp-ig-w3-d1-slide2.html",  png: "JJP_IG_W3_D1_slide2_v1.png",   width: 1080, height: 1080 },
  { html: "jjp-ig-w3-d1-slide3.html",  png: "JJP_IG_W3_D1_slide3_v1.png",   width: 1080, height: 1080 },
  { html: "jjp-ig-w3-d1-story1.html",  png: "JJP_IG_W3_D1_story1_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d1-story2.html",  png: "JJP_IG_W3_D1_story2_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d2-endcard.html", png: "JJP_IG_W3_D2_endcard_v1.png",  width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d2-story1.html",  png: "JJP_IG_W3_D2_story1_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d2-story2.html",  png: "JJP_IG_W3_D2_story2_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d3-slide1.html",  png: "JJP_IG_W3_D3_slide1_v1.png",   width: 1080, height: 1080 },
  { html: "jjp-ig-w3-d3-slide2.html",  png: "JJP_IG_W3_D3_slide2_v1.png",   width: 1080, height: 1080 },
  { html: "jjp-ig-w3-d3-slide3.html",  png: "JJP_IG_W3_D3_slide3_v1.png",   width: 1080, height: 1080 },
  { html: "jjp-ig-w3-d3-slide4.html",  png: "JJP_IG_W3_D3_slide4_v1.png",   width: 1080, height: 1080 },
  { html: "jjp-ig-w3-d3-story1.html",  png: "JJP_IG_W3_D3_story1_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d3-story2.html",  png: "JJP_IG_W3_D3_story2_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d4-single.html",  png: "JJP_IG_W3_D4_single_v1.png",   width: 1080, height: 1080 },
  { html: "jjp-ig-w3-d4-story1.html",  png: "JJP_IG_W3_D4_story1_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d4-story2.html",  png: "JJP_IG_W3_D4_story2_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d5-endcard.html", png: "JJP_IG_W3_D5_endcard_v1.png",  width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d5-story1.html",  png: "JJP_IG_W3_D5_story1_v1.png",   width: 1080, height: 1920 },
  { html: "jjp-ig-w3-d5-story2.html",  png: "JJP_IG_W3_D5_story2_v1.png",   width: 1080, height: 1920 },
];

const PORT = process.env.MOCKUP_PORT || "23636";

console.log("Launching browser…");
const browser = await puppeteer.launch({
  headless: true,
  executablePath: "/home/runner/workspace/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome",
  args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--font-render-hinting=none"],
});

for (const t of TARGETS) {
  const fileUrl = `http://localhost:${PORT}/__mockup/ads/${t.html}`;
  const outputPath = path.join(EXPORTS_DIR, t.png);
  console.log(`Rendering ${t.html} (${t.width}×${t.height})…`);
  const page = await browser.newPage();
  await page.setViewport({ width: t.width, height: t.height, deviceScaleFactor: 1 });
  await page.goto(fileUrl, { waitUntil: "networkidle0", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: outputPath, clip: { x: 0, y: 0, width: t.width, height: t.height }, omitBackground: false });
  chmodSync(outputPath, 0o644);
  await page.close();
  console.log(`  → saved ${t.png}`);
}

await browser.close();
console.log(`\nExported ${TARGETS.length} PNGs to public/ads/exports/`);
