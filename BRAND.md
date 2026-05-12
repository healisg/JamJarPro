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
