import puppeteer from "puppeteer";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync, writeFileSync, chmodSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ADS_DIR = path.join(__dirname, "public", "ads");
const EXPORTS_DIR = path.join(ADS_DIR, "exports");

mkdirSync(EXPORTS_DIR, { recursive: true });

const OUTCOMES = [
  { n: 1, figure: "24 hrs.",  cream: "24 ", amber: "hrs.", line: "Invoice sent &rarr; payment cleared." },
  { n: 2, figure: "£0",       cream: "",    amber: "£0",   line: "Lost to double-bookings." },
  { n: 3, figure: "10 min.",  cream: "10 ", amber: "min.", line: "UK tax, sorted and exported." },
  { n: 4, figure: "1",        cream: "",    amber: "1",    line: "Calendar. Every gig. Every band." },
  { n: 5, figure: "2 taps",   cream: "2 ",  amber: "taps", line: "Quote &rarr; invoice. Done." },
];

function renderCard({ format, width, height, heroSize, outcomeSize, padding, glowSize, wordmarkH, ruleW, cornerSize, domainSize, outcomeMarginTop, heroTop = "50%", cream, amber, line, figure, n }) {
  const u = (px) => `calc(var(--u) * ${px})`;
  const padParts = padding.split(' ').map(p => parseInt(p, 10));
  const [pT, pR, pB, pL] = [padParts[0], padParts[1], padParts[2] ?? padParts[0], padParts[3] ?? padParts[1] ?? padParts[0]];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=${width}, initial-scale=1.0" />
<title>JamJar Pro &mdash; IG Outcome ${n} (${format}) &mdash; ${figure}</title>
<link rel="stylesheet" href="/__mockup/fonts/fonts-embedded.css" />
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #0a0a0f; }
  body { display: flex; align-items: center; justify-content: center; }
  .frame {
    --u: calc(100vw / ${width});
    width: 100vw;
    height: ${u(height)};
    max-height: 100vh;
    flex-shrink: 0;
    background:
      radial-gradient(circle ${u(glowSize)} at 50% 50%, rgba(245,158,11,0.14), transparent 65%),
      radial-gradient(ellipse ${u(Math.round(width * 0.6))} ${u(Math.round(height * 0.4))} at 18% 88%, rgba(245,158,11,0.10), transparent 62%),
      radial-gradient(ellipse ${u(Math.round(width * 0.55))} ${u(Math.round(height * 0.32))} at 92% 10%, rgba(245,158,11,0.045), transparent 70%),
      radial-gradient(ellipse 100% 100% at 50% 50%, rgba(15,15,22,0) 60%, rgba(0,0,0,0.45) 100%),
      #0a0a0f;
    position: relative;
    padding: ${u(pT)} ${u(pR)} ${u(pB)} ${u(pL)};
  }
  .top { position: absolute; top: ${u(pT)}; left: ${u(pL)}; }
  .amber-rule { width: ${u(ruleW)}; height: ${u(2)}; background: #f59e0b; margin-top: ${u(12)}; }
  .hero {
    position: absolute;
    left: 0; right: 0;
    top: ${heroTop};
    transform: translateY(-50%);
    text-align: center;
    z-index: 2;
  }
  .hero-number {
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 700;
    font-size: ${u(heroSize)};
    line-height: 0.95;
    letter-spacing: -0.02em;
    color: #f5efe2;
  }
  .hero-number .key {
    color: #f59e0b;
    font-style: italic;
  }
  .outcome-line {
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 400;
    font-size: ${u(outcomeSize)};
    line-height: 1.2;
    letter-spacing: -0.005em;
    color: #f5efe2;
    margin-top: ${u(outcomeMarginTop)};
  }
  .footer {
    position: absolute;
    bottom: ${u(pB)};
    left: ${u(pL)};
  }
  .domain {
    font-family: 'Inter', sans-serif;
    font-size: ${u(domainSize)}; font-weight: 600;
    letter-spacing: 0.14em; text-transform: uppercase;
    color: rgba(245,158,11,0.65);
  }
  .amber-corner {
    position: absolute; bottom: 0; right: 0;
    width: ${u(cornerSize)}; height: ${u(cornerSize)};
    border-top: ${u(2)} solid rgba(245,158,11,0.28);
    border-left: ${u(2)} solid rgba(245,158,11,0.28);
    pointer-events: none;
  }
</style>
</head>
<body>
<div class="frame">
  <div class="amber-corner"></div>
  <div class="top">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 378 68" role="img" aria-label="JamJar Pro" style="height:${u(wordmarkH)};width:auto;display:block;">
      <title>JamJar Pro</title>
      <text x="0" y="52" font-family="'Playfair Display', Georgia, serif" font-size="52" font-weight="400" letter-spacing="-0.5" fill="#f5efe2">JamJar<tspan font-style="italic" fill="#f59e0b"> Pro</tspan><tspan fill="#f59e0b" dx="-2">.</tspan></text>
    </svg>
    <div class="amber-rule"></div>
  </div>
  <div class="hero">
    <div class="hero-number">${cream ? `<span>${cream}</span>` : ""}<span class="key">${amber}</span></div>
    <div class="outcome-line">${line}</div>
  </div>
  <div class="footer">
    <span class="domain">jamjarpro.com</span>
  </div>
</div>
</body>
</html>
`;
}

const PORTRAIT = {
  format: "portrait",
  width: 1080,
  height: 1350,
  heroSize: 220,
  outcomeSize: 44,
  padding: "64px 72px 56px 72px",
  glowSize: 520,
  wordmarkH: 38,
  ruleW: 40,
  cornerSize: 90,
  domainSize: 14,
  outcomeMarginTop: 36,
};

const SQUARE = {
  format: "square",
  width: 1080,
  height: 1080,
  heroSize: 200,
  outcomeSize: 40,
  padding: "60px 72px 52px 72px",
  glowSize: 500,
  wordmarkH: 36,
  ruleW: 40,
  cornerSize: 90,
  domainSize: 13,
  outcomeMarginTop: 32,
};

const STORY = {
  format: "story",
  width: 1080,
  height: 1920,
  heroSize: 280,
  outcomeSize: 48,
  padding: "96px 88px 220px 88px",
  glowSize: 600,
  wordmarkH: 42,
  ruleW: 44,
  cornerSize: 110,
  domainSize: 15,
  outcomeMarginTop: 44,
  heroTop: "48%",
};

const TARGETS = [];

for (const o of OUTCOMES) {
  for (const fmt of [PORTRAIT, SQUARE, STORY]) {
    const filename = `ig-outcome-${o.n}-${fmt.format}.html`;
    const html = renderCard({ ...fmt, ...o });
    writeFileSync(path.join(ADS_DIR, filename), html, "utf8");
    chmodSync(path.join(ADS_DIR, filename), 0o644);
    TARGETS.push({ html: filename, png: filename.replace(".html", ".png"), width: fmt.width, height: fmt.height });
  }
}

console.log(`Wrote ${TARGETS.length} HTML files`);

console.log("Launching browser…");
const browser = await puppeteer.launch({
  headless: true,
  executablePath: "/home/runner/workspace/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome",
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--font-render-hinting=none",
  ],
});

for (const t of TARGETS) {
  const fileUrl = `http://localhost:23636/__mockup/ads/${t.html}`;
  const outputPath = path.join(EXPORTS_DIR, t.png);

  console.log(`Rendering ${t.html} (${t.width}x${t.height})…`);
  const page = await browser.newPage();
  await page.setViewport({ width: t.width, height: t.height, deviceScaleFactor: 1 });
  await page.goto(fileUrl, { waitUntil: "networkidle0", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 400));

  await page.screenshot({
    path: outputPath,
    clip: { x: 0, y: 0, width: t.width, height: t.height },
    omitBackground: false,
  });
  chmodSync(outputPath, 0o644);
  await page.close();
  console.log(`  → saved ${t.png}`);
}

await browser.close();
console.log(`\nExported ${TARGETS.length} PNGs to public/ads/exports/`);
