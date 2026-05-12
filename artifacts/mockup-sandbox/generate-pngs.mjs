import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ADS_DIR = path.join(__dirname, "public", "ads");
const EXPORTS_DIR = path.join(ADS_DIR, "exports");

const FRAMES = [
  { file: "frame-1.html", out: "frame-1.png", title: "Frame 1 — Musicians deserve clarity." },
  { file: "frame-2.html", out: "frame-2.png", title: "Frame 2 — Gig admin shouldn't be chaos." },
  { file: "frame-3.html", out: "frame-3.png", title: "Frame 3 — Gigs. Payments. Expenses." },
  { file: "frame-4.html", out: "frame-4.png", title: "Frame 4 — Built for working musicians." },
  { file: "frame-5.html", out: "frame-5.png", title: "Frame 5 — Stop tracking gigs in WhatsApp." },
];

const WIDTH = 608;
const HEIGHT = 1080;

mkdirSync(EXPORTS_DIR, { recursive: true });

console.log("Launching browser…");
const browser = await puppeteer.launch({
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--font-render-hinting=none",
  ],
});

for (const frame of FRAMES) {
  const inputPath = path.join(ADS_DIR, frame.file);
  const outputPath = path.join(EXPORTS_DIR, frame.out);
  const fileUrl = `file://${inputPath}`;

  console.log(`Rendering ${frame.file}…`);
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  await page.goto(fileUrl, { waitUntil: "networkidle0", timeout: 30000 });

  await page.screenshot({
    path: outputPath,
    clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
    omitBackground: false,
  });

  await page.close();
  console.log(`  → saved ${frame.out}`);
}

await browser.close();
console.log("\nAll 5 frames exported to public/ads/exports/");
