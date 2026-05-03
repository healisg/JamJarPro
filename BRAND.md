# JamJar Pro — Brand Guidelines

This is the single source of truth for how JamJar Pro (JJP) should look and feel. If something here conflicts with what you see elsewhere in the codebase, this doc wins — please update the code, or update this doc if the brand has actually moved on.

Brand direction locked: **2026-04-29 — "Midnight Stage"** (Direction A, chosen after a 14-site competitor visual audit across Direct / Adjacent / Aspirational buckets).

---

## 1. Brand story & positioning

JamJar Pro is the digital back office for gigging musicians — gigs, money, calendar, invoices, quotes, band admin, and tax in one place. The brand voice is **editorial, confident, and a little vintage record-shop**: think a well-curated jazz reissue label rather than a generic SaaS dashboard. Warm, hand-stamped, type-led — never childish, never corporate-cold.

Two short ways to say it:
- *Premium tools for working musicians, in a midnight serif jacket.*
- *The quiet authority of a great liner-notes booklet, applied to software.*

---

## 2. Logo lockup — Editorial Wordmark

The official mark is the **Editorial Wordmark**: a pure-type lockup, no glyph, no jam jar.

**Anatomy:**
- "JamJar" — Playfair Display, regular weight, cream `#f5f5dc`
- "Pro" — Playfair Display, *italic*, amber (`text-amber-400`, i.e. Tailwind amber 400)
- Trailing "." — Playfair Display, amber, nudged left with `-ml-0.5` so it sits tight against "Pro"
- Baselines aligned (`items-baseline`), small gap (`gap-1.5`), tight tracking (`tracking-tight`), `leading-none`
- Always exposed to assistive tech as a single unit via `aria-label="JamJar Pro"`

**Sizes already in use:**
- Landing header: `text-[28px]` mobile → `text-[34px]` desktop (`md:text-[34px]`)
- Landing footer: `text-base` (16px)

**Where it lives in code today:**
- `client/src/pages/landing-page.tsx:346-354` — production header lockup
- `client/src/pages/landing-page.tsx:1112-1115` — footer lockup
- `artifacts/mockup-sandbox/src/components/mockups/logo-variants/EditorialWordmark.tsx` — reference mockup with the chosen direction in real header context

**Do:**
- Keep the type contrast: regular roman "JamJar" + italic "Pro" + amber period.
- Keep cream-on-midnight for "JamJar"; only "Pro" and "." carry the amber accent.
- Use the existing aria-label so screen readers say "JamJar Pro" as one name.

**Don't:**
- No jam-jar illustration, no fruit, no glyph of any kind.
- No rounded sans-serif wordmark — Playfair Display only.
- No purple, no gradient fills, no drop shadows on the wordmark.
- Don't recolour "JamJar" amber or "Pro" cream — the contrast *is* the mark.
- Don't add a tagline inside the lockup; taglines live in the surrounding hero copy.

---

## 3. Colour palette

Amber is the **only** brand accent. Green is reserved for semantic income/success/confirmed states. There is no purple anywhere in the brand.

All values are HSL and live as CSS variables in `client/src/index.css`.

**Dark mode (the brand-defining surface — Midnight Stage):**

```
--background           230 22% 7%    /* deep midnight canvas */
--card                 228 20% 11%   /* surface above background */
--sidebar-background   230 24% 5%    /* darker still — the "stage floor" */
--foreground           35 18% 92%    /* warm cream text */
--primary              35 72% 50%    /* warm amber — buttons, links, accents */
--accent               35 72% 50%    /* same amber */
--primary-foreground   228 22% 7%    /* midnight text on amber buttons (gold-on-black look) */
--muted                228 18% 13%
--border               228 16% 18%
```

**Light mode (kept usable but secondary to dark):**

```
--background           0 0% 100%
--foreground           225 30% 9%
--primary / --accent   35 72% 46%    /* slightly deeper amber for contrast on white */
--primary-foreground   225 30% 8%
```

**Semantic green (success / income / confirmed only — never decorative):**

```
--chart-2 (light)      142 76% 36%
--chart-2 (dark)       142 60% 42%
```

**Cream literal used in the wordmark:** `#f5f5dc` (matches the warm cream feel of `--foreground` in dark mode without depending on the variable).

**Rules of thumb:**
- Amber on midnight = the signature look. Use amber sparingly, as a *signal* (CTAs, the wordmark "Pro.", the accent on a stat) — not as fill for big surfaces.
- Don't introduce new accent hues. If you need another colour, reach for a tint of midnight or cream first.
- Buttons: amber background, midnight `--primary-foreground` text. That gold-on-black contrast is the premium tell.

---

## 4. Typography

Two families, no third.

- **Playfair Display** — editorial serif, used for hero headlines, section titles, and the wordmark. Italics are part of the voice, not a flourish — lean on them (e.g. *"beat."*, *"Pro"*).
- **Inter** — every body, UI label, button, form field, table, and tooltip.

**Utility:** `.font-display` (defined in `client/src/index.css`) sets Playfair Display. Use it on `<h1>`, `<h2>`, hero copy, and section titles. Body text inherits Inter from `body`.

**Hero copy target:** one line, ≤6 words. If it doesn't fit in six words, the line isn't sharp enough yet.

**Weight & treatment notes:**
- Display headlines: regular or semibold Playfair, never all-caps.
- Mono-caps eyebrows ("CATALOG NO. 001", "SIDE A", etc.) are an Inter treatment — uppercase, tracked out, small, muted — used to label sections in liner-notes style.
- Numbers and money in the app stay in Inter for legibility; don't set figures in Playfair.

---

## 5. Voice & layout principles

- **Feeling-led hero, not product-screenshot-first.** The fold sells the mood. Product screenshots come further down.
- **Whitespace = authority.** Don't cram the fold. Let the type breathe.
- **Type-led design.** When in doubt, solve a layout problem with typography (size, weight, italic, colour) before adding a card, border, or icon.
- **Mono-caps eyebrows** above section titles to give a curated, catalogued feel.
- **Liner-notes / hand-stamped detailing** where it fits — catalogue numbers, "SIDE A / SIDE B" framing, corner-clipped CTA buttons, subtle paper-grain overlays. Use sparingly so it stays special.
- **Vintage record-shop, not retro pastiche.** Modern spacing, modern interactions — the vintage cue is in the type and the palette, not in skeuomorphic textures.

---

## 6. Inspirations

The brand was anchored against four references. Each contributes one specific thing — we don't try to be any of them wholesale.

- **Snarky Puppy** — midnight canvas + warm gold accent, type-led posters. *Take:* the colour story and the confidence to let type carry a layout.
- **Bandzoogle** — editorial serif on a dark canvas for a music audience. *Take:* the proof that musicians respond to editorial typography over generic SaaS sans.
- **Wave Apps** — typographic confidence in a finance product. *Take:* the permission to lead with words, not dashboards, even when the product is financial.
- **Apple** — whitespace authority and one-line copy discipline. *Take:* the restraint — short headlines, generous space, one idea per fold.

---

## 7. Where the brand lives in code

A short pointer list so you can find the brand in the repo without grepping:

- **Colour tokens & `.font-display` utility:** `client/src/index.css`
- **Production header wordmark:** `client/src/pages/landing-page.tsx:346-354`
- **Production footer wordmark:** `client/src/pages/landing-page.tsx:1112-1115`
- **Reference logo mockup (Editorial Wordmark in real header context):** `artifacts/mockup-sandbox/src/components/mockups/logo-variants/EditorialWordmark.tsx`
- **Other logo directions explored before the lockup was chosen** (kept for context only, not for use): sibling files in `artifacts/mockup-sandbox/src/components/mockups/logo-variants/`
- **Brief summary in the project overview:** `replit.md` → "Brand Direction — A: Midnight Stage" section

---

## 8. Exportable brand assets

Static files for use outside the app — favicons, PWA icons, social cards, email signatures, partner decks.

All assets live in `client/public/brand/`. They are served at `/brand/…` in the app.

| File | Format | Size | Use |
|------|--------|------|-----|
| `wordmark.svg` | SVG (transparent bg) | scalable | Emails, PDFs, slide decks, any surface that can render SVG |
| `wordmark-on-dark.svg` | SVG (midnight bg) | scalable | Quick preview / embed on any light surface |
| `favicon.svg` | SVG | 32×32 grid | Browser tab icon — modern browsers (Chrome 80+, Firefox 41+, Safari 17+) |
| `favicon.ico` | ICO (16 / 32 / 48 px) | multi | Browser tab icon — legacy browsers and fallback |
| `app-icon-512.png` | PNG | 512×512 | PWA icon, social media avatar, apple-touch-icon |
| `og-image-1200x630.png` | PNG | 1200×630 | Open Graph / Twitter card share image |

**Favicon wiring (already in `client/index.html`):**
```html
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/brand/favicon.ico" sizes="any" />
<link rel="apple-touch-icon" href="/brand/app-icon-512.png" />
```

**Reproduction:** All PNG assets were generated from SVG sources using ImageMagick with the Playfair Display variable-weight TTF (Google Fonts). To regenerate, install the font locally and re-run the conversion commands. The SVG files are the source of truth for the vector mark.
