---
name: Social/ad PNG export pipeline
description: How to render ad/social HTML cards to PNG in the mockup-sandbox without capturing Chrome error pages.
---

# Social/ad PNG export pipeline

Ad/social HTML source lives in `artifacts/mockup-sandbox/public/ads/`. Exports go to `artifacts/mockup-sandbox/public/ads/exports/`, then get copied to `.canvas/assets/` to be served on the canvas via port 5904.

## The correct render route
- The vite dev server (workflow "Component Preview Server") serves the ad HTML at `http://localhost:23636/__mockup/ads/<file>.html`.
- The `__mockup/` prefix is required. Plain `/ads/<file>.html` and the canvas port `5904` both return 404 for the HTML.
- Use the existing puppeteer script `artifacts/mockup-sandbox/export-tt-w3.mjs` as the pattern: it waits for `networkidle0` + `document.fonts.ready` before screenshotting. Just edit its `TARGETS` list and run `node export-tt-w3.mjs` from the sandbox dir.

**Why:** A one-off `chrome --headless --screenshot http://localhost:5904/ads/...` silently captured Chrome's "This localhost page can't be found" error page for every card — the broken PNGs looked plausible by file size and were only caught when the user eyeballed the canvas. Always render through the `__mockup` route on the vite port, and visually verify at least one exported PNG with the read tool before publishing.

## Canvas cache-busting
- Canvas images are served from `.canvas/assets/` over port 5904. `?v=` query params break MIME-type detection — do NOT use them.
- To force the canvas/browser to drop a stale cached image, write a **new filename** (bump `_vN`) and update the shape `src`. Overwriting the same filename leaves the old cached bytes showing.
