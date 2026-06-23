import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync, chmodSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXPORTS_DIR = path.join(__dirname, "public", "ads", "exports");
mkdirSync(EXPORTS_DIR, { recursive: true });
const PORT = process.env.MOCKUP_PORT || "23636";

const TARGETS = [
  { html: "jjp-tt-w3-d1-stat.html", png: "JJP_TT_W3_D1_stat_v2.png" },
  { html: "jjp-tt-w3-d2-stat.html", png: "JJP_TT_W3_D2_stat_v2.png" },
  { html: "jjp-tt-w3-d3-stat.html", png: "JJP_TT_W3_D3_stat_v2.png" },
  { html: "jjp-tt-w3-d4-stat.html", png: "JJP_TT_W3_D4_stat_v2.png" },
  { html: "jjp-tt-w3-d5-stat.html", png: "JJP_TT_W3_D5_stat_v1.png" },
];

const browser = await puppeteer.launch({
  headless: true,
  executablePath: "/home/runner/workspace/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome",
  args: ["--no-sandbox","--disable-setuid-sandbox","--disable-dev-shm-usage","--disable-gpu","--font-render-hinting=none"],
});

for (const t of TARGETS) {
  const url = `http://localhost:${PORT}/__mockup/ads/${t.html}`;
  const out = path.join(EXPORTS_DIR, t.png);
  console.log(`Rendering ${t.html}…`);
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: "networkidle0", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: out, clip: { x:0, y:0, width:1080, height:1920 }, omitBackground: false });
  chmodSync(out, 0o644);
  await page.close();
  console.log(`  → ${t.png}`);
}

await browser.close();
console.log("Done.");
