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

> **Ad/social override:** for any static creative (X, TikTok, Instagram, OG cards, paid display), the wordmark uses the literal hex values defined in **§12.1** (cream `#f5efe2`, amber `#f59e0b`) — **not** `text-amber-400` / `#f5f5dc`. The Tailwind class values below describe the **in-app** wordmark only.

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

> **Ad/social override:** for any static creative outside the app (X, TikTok, Instagram, OG cards, paid display), use the literal hex values in **§12.1** as the source of truth, not the HSL tokens below. The HSL tokens below govern the **in-app UI** only.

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

---

## 9. Illustration direction — Type Only

**Decision: No character or scene illustration anywhere in the product or marketing.**

The brand is type-led by design. Introducing illustrations risks diluting the editorial authority and pulling the aesthetic toward generic SaaS territory. Every layout problem should be solved with typography first, then colour, then negative space — not by reaching for a spot illustration.

### What this means in practice

**Empty states**
No empty-box cartoons, no characters holding magnifying glasses. Empty states use:
- A mono-caps eyebrow label (e.g. `NO GIGS YET`) in Inter, muted, tracked out.
- One short line of cream body copy explaining what goes here.
- A single amber CTA button.
- Optional: a thin amber horizontal rule (1px) above the label for visual punctuation. Nothing else.

**Onboarding / walkthroughs**
If a step needs a visual aid, use a cropped, minimal product screenshot — not an illustration. Annotate with type labels rather than illustrated callouts.

**Marketing surfaces**
Decorative visual weight comes from enlarged Playfair Display pull quotes, abstract geometric crops (straight lines, rectangles, catalogue-number grids), or the paper-grain overlay technique already established in the landing page — never from characters, icons used decoratively, or scene art.

**Icons**
Lucide icons (`lucide-react`) are the only icon system. They are functional signals — they label an action or a data type. Do not use icons as decorative illustration.

### What is allowed
- Typographic "art" treatments: an oversize italic word, a rotated catalogue number, a split cream/amber headline.
- Abstract geometric marks: a single amber hairline, a corner clip, a ruled grid used as section structure.
- Product screenshots (contained, not full-bleed background).

### Do / Don't
**Do:** Solve visual interest problems with scale, weight, italic, and whitespace.
**Don't:** Commission or embed spot illustrations, character art, or hand-drawn elements of any kind.
**Don't:** Use emoji decoratively on marketing surfaces or in the app UI.

---

## 10. Photography direction

Photography may appear on the landing page, marketing emails, and social cards — not inside the app UI itself.

### What it should look like

**Subject matter**
- Working musicians in their natural environment: on stage, in rehearsal rooms, loading gear, reading a setlist, checking a phone in a green room.
- Real performance light — stage wash, a single overhead, a monitor glow. Not studio-lit portrait setups.
- Candid and documentary in feel. The subject does not need to look at the camera; they should look absorbed in the work.

**Mood & treatment**
- Low-key and contrasty. Blacks should be deep; the subject is pulled out by a single warm light source — amber/gold stage light reads as on-brand.
- Colour grade: desaturated midtones with warm highlights. A slight amber or golden cast in the highlights is acceptable and on-brand; blue/cold-toned grading is not.
- Black-and-white is permitted for editorial contexts (pull quotes, artist spotlights) when it adds authority. Avoid sepia tints.
- Avoid: clean white backgrounds, bright flat studio lighting, "musicians laughing at a laptop", generic stock happiness.

**What to avoid**
- Stock photo clichés: headphones around the neck, air guitar, exploding confetti concerts.
- Wide establishing crowd shots used as page-width background images (accessibility and readability issue per layout principles).
- Any image where the amber CTA or cream headline would be unreadable when overlaid.

### Where photography can appear
- **Landing page:** As foreground content in a contained element (a card, a half-width panel, a framed editorial block). Never as a full-bleed background behind text.
- **Blog / marketing articles:** As a header image in a constrained column width, not full-viewport.
- **Social / OG cards:** The `og-image-1200x630.png` asset may use a photography treatment as a background if the wordmark and tagline remain legible (minimum contrast ratio 4.5:1).
- **Inside the app:** Not used. App surfaces are type and data only.

### Sourcing
Prefer licensed editorial or concert photography. If using stock, filter to documentary / photojournalism collections (e.g. Getty Editorial, Unsplash "music live" collections) and apply the colour grade described above. Always verify licensing allows commercial use.

---

## 11. Motion & animation guidelines

Motion is a supporting voice — it should feel like a well-edited liner note: present and purposeful, never flashy. The "whitespace = authority" principle applies to time as much as space: pauses and restraint matter.

### Core easing vocabulary

| Purpose | Easing | Notes |
|---------|--------|-------|
| UI elements entering the screen | `ease-out` (decelerate in) | Things arrive with energy and settle |
| UI elements leaving / dismissing | `ease-in` (accelerate out) | Things exit quickly, no lingering |
| Hover / micro-interactions | `ease-out` | Snappy feel, never elastic |
| Ambient / looping animations | `ease-in-out` | Smooth, seamless loops |

**No spring physics, no elastic easing, no bounce.** The brand is quiet authority, not playful.

### Duration ranges

| Context | Duration | CSS / Framer |
|---------|----------|--------------|
| Micro-interactions (hover, focus ring, colour change) | 150–200 ms | `duration-150` / `duration-200` |
| Component enter / exit (card, modal, toast) | 200–300 ms | `duration-200` / `duration-300` |
| Page-section entrance (scroll-triggered or route-level) | 450–600 ms | `transition={{ duration: 0.5, ease: 'easeOut' }}` |
| Ambient / looping (shimmer, float) | 2 000–8 000 ms | Defined in `@keyframes` in `index.css` |

**Nothing in the product UI should take longer than 600 ms.** If something needs longer, the animation is doing too much.

### What already exists in the codebase (reconciled)

The animations defined in `client/src/index.css` are already consistent with these rules:

| Class | Duration | Easing | Status |
|-------|----------|--------|--------|
| `.animate-slide-up` | 500 ms | `ease-out` | Approved — use for list items, cards entering |
| `.animate-slide-right` | 500 ms | `ease-out` | Approved — use for sidebar or panel entrances |
| `.animate-scale` | 300 ms | `ease-out` | Approved — use for modals and dialogs |
| `.fade-in` | 300 ms | `ease-in-out` | Approved — use for page-level fades |
| `.animate-shimmer` | 2 000 ms | linear | Approved — skeleton loading states only |
| `.animate-float` | 3 000 ms | `ease-in-out` | Use sparingly — feature highlights, not generic cards |
| `.animate-bounce-subtle` | 2 000 ms | `ease-in-out` | **Deprecated** — do not add new uses; migrate existing uses to `.animate-float`. Bouncy motion conflicts with the "no bounce" principle. |
| `.animate-spin-slow` | 8 000 ms | linear | Loading indicators only |
| `.animate-gradient` | 8 000 ms | `ease` | Do not use on dark-mode surfaces (violates type-on-midnight rule); the animated gradient shifts attention away from content |

Framer Motion `whileHover={{ y: -4 }}` with `transition={{ duration: 0.2 }}` is the standard card hover lift — do not increase the lift beyond 5 px or the duration beyond 200 ms.

### When to animate vs. not

**Animate:**
- Route transitions (fade or slide-up on page enter).
- Cards or list items entering the viewport for the first time.
- Modal / dialog open and close.
- Skeleton → loaded content (opacity fade, no layout shift).
- Hover lifts on interactive cards.
- CTA button hover state (colour shift via CSS transition, no transform).

**Do not animate:**
- Static text content — headlines, body copy, labels do not animate in.
- Tables and data grids — data should appear immediately, no staggered row animation.
- The wordmark or logo in any context.
- Decorative dividers, rules, or borders.
- Anything inside a `prefers-reduced-motion: reduce` media query context (all animations must be suppressed — use `@media (prefers-reduced-motion: reduce) { * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; } }`).

### Reduced-motion rule

All animations must be suppressed for users who have requested reduced motion at the OS level. This is both an accessibility requirement and consistent with the brand principle that stillness has authority. A `prefers-reduced-motion` block is the highest-priority override — no exceptions.

**Implementation checklist** (what needs to exist in the codebase to enforce this):

1. **CSS layer** — add the following block at the end of `client/src/index.css` so all CSS keyframe animations and transitions are instantly disabled for affected users:
   ```css
   @media (prefers-reduced-motion: reduce) {
     *, *::before, *::after {
       animation-duration: 0.01ms !important;
       animation-iteration-count: 1 !important;
       transition-duration: 0.01ms !important;
     }
   }
   ```

2. **Framer Motion layer** — any component using Framer Motion `motion.*` should wrap its transition config with the `useReducedMotion()` hook from `framer-motion`. When the hook returns `true`, pass `{ duration: 0 }` or skip the animation variant entirely:
   ```tsx
   const shouldReduceMotion = useReducedMotion();
   // ...
   transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.5, ease: 'easeOut' }}
   ```

3. **No new motion patterns** should be introduced without confirming both layers above are respected.

---

## 12. Ad & Social Creative Standard — Midnight Stage

This section is the **single source of truth** for any social or ad creative (X / Twitter, TikTok, Instagram, LinkedIn, YouTube thumbnails, paid display). If anything earlier in this doc disagrees, this section wins for ad/social work. Anchored to the canonical OG cards (`client/public/og-card-*.html`) and the home page hero.

### 12.1 Canonical colour values (hex, locked)

Use these literal hex values in every static creative. No HSL conversion drift, no Tailwind class shorthand, no invented variants.

| Token | Hex | Use |
|---|---|---|
| Ink (background) | `#0a0a0f` | Solid base. Never lighten, never gradient-shift. |
| Cream | `#f5efe2` | Headlines, body, wordmark "JamJar". |
| Amber | `#f59e0b` | The single accent. Wordmark "Pro.", CTA fill, eyebrow rules, the ONE italic payoff word per headline. (This is Tailwind `amber-500`.) |
| Amber-soft | `#b8770a` | Subtle hairlines, secondary marks. Never on type larger than 14px. |
| Sub / muted | `#cdc3b0` | Subtitles, taglines, meta lines. |
| Amber @ 0.65 | `rgba(245,158,11,0.65)` | Domain label (e.g. `JAMJARPRO.COM`). |
| Amber @ 0.28 | `rgba(245,158,11,0.28)` | Corner brackets, decorative hairlines. |

**Forbidden ambers (do not use, ever):** `#C8853A` (dusty brown — historical drift error), `#fbbf24` (`amber-400` — too pale for ad surfaces; reserved for in-app wordmark only). When in doubt, **`#f59e0b` always wins on ad/social**.

### 12.2 Background depth recipe (the "lit stage" look)

Every social/ad surface uses the same 3-layer radial-gradient stack on top of `#0a0a0f`. This produces the warm-stage-light feel without ever drifting toward "gradient SaaS".

**Do not paste the gradient stack inline anymore.** It lives in one shared partial:

- Canonical: `artifacts/mockup-sandbox/public/ads/midnight-stage.css`
- Mirror (for files served by the main app, e.g. OG cards under `client/public/`): `client/public/midnight-stage.css` — keep the rule bodies (every selector, every value) in sync with the canonical. Only the file-header comment differs (mirror header explains the duplication and points at the canonical).

Link the partial and apply a utility class on the frame; do not redeclare the `background:` stack:

```html
<link rel="stylesheet" href="./midnight-stage.css" />
…
<div class="frame midnight-stage">…</div>
```

Available utility classes:

| Class | When to use |
|---|---|
| `.midnight-stage` | Default 3-layer stack: warm bloom bottom-left @ `18% 78%`, faint upper-right ambient @ `92% 14%`, centre vignette. |
| `.midnight-stage--center-bloom` | Headline-centred layouts (IG outcome cards). Adds a 4th centre bloom @ `50% 50%` so the number/payoff sits in the spotlight. |
| `.midnight-stage--hero-glow` | Layouts with a hero object (vinyl, instrument). Swaps the upper-right ambient for a `circle` backstage spotlight. Override position with `--ms-hero-x` / `--ms-hero-y` (default `78% 50%`). |

For canvases that scale via a `--u` unit (every ad in `mockup-sandbox/public/ads/`), set `--ms-u: var(--u)` on the frame so the gradient ellipse sizes scale with the canvas. Default is `1px` (used by fixed-pixel surfaces like OG cards).

Reference recipe (for documentation only — copy the CSS file, not these lines):

```css
background:
  radial-gradient(ellipse 720px 520px at 18% 78%, rgba(245,158,11,0.10), transparent 62%),  /* warm bloom under copy/CTA */
  radial-gradient(ellipse 600px 420px at 92% 14%, rgba(245,158,11,0.045), transparent 70%), /* faint upper-right ambient */
  radial-gradient(ellipse 1200px 700px at 50% 50%, rgba(15,15,22,0) 60%, rgba(0,0,0,0.45) 100%), /* corner vignette */
  #0a0a0f;
```

### 12.3 Typography rules for creatives

- **Family:** Playfair Display for the headline, Inter for everything else. No third family.
- **Weight:** Headlines are Playfair Display **700** (bold). Not regular. Bold serif on midnight is the brand tell at thumb-scale.
- **Headline accent — the payoff rule:** exactly **ONE** payoff phrase per headline gets the full amber italic treatment (colour `#f59e0b`, `font-style: italic`). It is *typically* a single word that lands the message (e.g. *inbox.*, *sings.*, *beat.*) but **may extend to a short closing phrase** when the punch needs the full close (e.g. *actually needs.*, *We handle the rest.*). Hard limits: never amber the entire headline; never start the amber phrase mid-clause on a connective ("the", "your", "with", "to", "a"); never amber more than one continuous phrase per headline. If the amber phrase is longer than ~3 words, the headline isn't sharp enough — rewrite first.
- **Trailing punctuation:** the period after the payoff word is part of the amber italic ("inbox.", not "inbox").
- **Wordmark on creatives:** `JamJar Pro.` — "JamJar" cream `#f5efe2` regular, "Pro." amber `#f59e0b` italic, sitting on a 40×2px amber rule below.
- **Eyebrow / domain label:** Inter, uppercase, tracked, ~12px, in `rgba(245,158,11,0.65)`.
- **Hierarchy target:** ≤6 words per headline. If it doesn't fit, the line isn't sharp enough.

### 12.4 Layout grammar

Reusable scaffold across formats — only the canvas dimensions change.

- **Top-left:** wordmark + 40×2px amber rule.
- **Centre/left:** headline (2 lines max) → sub line in cream `#f5efe2` at ~50–60% opacity → CTA button (amber fill `#f59e0b`, ink `#0a0a0f` text, all-caps, tracked, with `→`).
- **Bottom-left:** `JAMJARPRO.COM` in faded amber.
- **Bottom-right:** subtle corner bracket in `rgba(245,158,11,0.28)`, forming an ⌐. Hard spec: `90×90px` box, `border-top` + `border-left` each `2px solid rgba(245,158,11,0.28)`, positioned absolute bottom-right, `pointer-events: none`. Liner-notes detail. Use the shared `.amber-corner` utility from `midnight-stage.css` (see §12.2) — `<div class="amber-corner"></div>` inside the frame. Do not redeclare these properties inline.
- **Right side (when present):** hero object — vinyl disc, instrument crop, type-only artefact. Never a stock photo background. Never a product screenshot in an ad.

### 12.5 Hard specs (paste-ready, no interpretation)

To eliminate drift on pixel-level details, every creative uses these exact values:

| Element | Spec |
|---|---|
| Frame outer padding (landscape) | `52px 60px 44px` |
| Wordmark size | Playfair Display, 32px, regular weight |
| Amber rule under wordmark | `40px × 2px`, `#f59e0b`, `margin-top: 12px` |
| Headline | Playfair Display 700, line-height 1.05, letter-spacing -0.01em |
| Sub line | Inter 18–20px, `#cdc3b0` (or `#f5efe2` @ 60% opacity) |
| CTA button | Inter 700, 12px, uppercase, tracked 0.14em, `#f59e0b` fill, `#0a0a0f` text, 4px radius, padding `14px 22px`, trailing ` →` |
| Domain label | Inter 12px, uppercase, tracked 0.14em, `rgba(245,158,11,0.65)` |
| Corner bracket | `90×90px`, `border-top` + `border-left` each `2px solid rgba(245,158,11,0.28)`, absolute bottom-right |
| Hero-object glow (when present) | `radial-gradient(circle 420px at <object-x> <object-y>, rgba(245,158,11,0.14), transparent 65%)` |

### 12.6 Format-specific dimensions

| Format | Canvas | Notes |
|---|---|---|
| X / Twitter post | 1200 × 675 | Landscape. Source files: `artifacts/mockup-sandbox/public/ads/x-post-{1-4}.html` |
| TikTok / Reels / Shorts | 1080 × 1920 | Portrait. Keep headline in safe zone (~12% inset top/bottom for UI overlay). |
| Instagram feed | 1080 × 1350 | Portrait 4:5. |
| Instagram story | 1080 × 1920 | Same safe-zone rule as TikTok. |
| LinkedIn post | 1200 × 627 | Same grammar as X. |
| OG card | 1200 × 630 | Reference: `client/public/og-card-*.html`. |

Avatar (square that crops to circle on every platform): `client/public/profile-avatar.jpg` — the J. monogram. Do not redesign, do not tint.

### 12.7 What "wrong" looks like (drift errors caught and locked out)

- ❌ Dusty brown amber `#C8853A` — wrong, was caught and replaced everywhere.
- ❌ Lightened/blueish midnight `#0d0f18` — wrong, deepens to `#0a0a0f`.
- ❌ Yellow-green cream `#f5f5dc` — wrong on ad surfaces, use `#f5efe2`.
- ❌ Amber on a full headline line, or on more than one word.
- ❌ Linear gradients of any kind on the background. Radial only.
- ❌ Stock photography as a hero. Type and brand objects (vinyl, monogram) only.
- ❌ Drop shadows on type. We light the surface, we don't shadow the words.

### 12.8 Reference files (visual ground truth)

When briefing a new creative, **read these first** before writing any HTML:

- `client/public/og-card-a.html` — canonical "Never miss a *beat.*" OG card. Reference for colour values and the payoff-phrase amber rule.
- `client/public/og-card-b.html` — image-split variant (left copy panel uses `.midnight-stage`, right side is a vinyl photo crop). Sanctioned non-§12.2 element: the right photo panel. Use when the brief calls for product photography.
- `client/public/og-card-c.html` — **sanctioned cognac liner-notes variant.** Intentionally diverges from §12.2: uses a cognac radial stack (`#3a1e08` → `#2a1606` → `#1a0d03`) with concentric record grooves to evoke a vintage album sleeve. Still imports `midnight-stage.css` and reuses the canonical `.midnight-stage-grain` overlay. Use sparingly — for warm/celebratory moments only. The §12.2 Midnight Stage remains the default for everything else.
- `artifacts/mockup-sandbox/public/ads/x-post-1.html` — reference for the standard landscape layout (left copy, empty right, corner bracket).
- `artifacts/mockup-sandbox/public/ads/x-post-4.html` — reference for the layout with a hero object (vinyl disc + backstage glow).
- `artifacts/mockup-sandbox/public/ads/midnight-stage.css` — canonical shared CSS partial for §12.2 background variants and the §12.4 amber corner. Mirrored at `client/public/midnight-stage.css` for files served by the main app. Keep the rule bodies of both files identical (only the header comment differs).
- `artifacts/mockup-sandbox/public/fonts/fonts-embedded.css` — mandatory font import for any new creative HTML in the mockup sandbox.
