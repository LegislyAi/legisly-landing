# Legisly Design System — Tangerine + Grotesque

For all frontend and UI work, follow the design system defined here. The
authoritative values are the `:root` variables in `styles.css`; this doc
describes how to use them. If the two disagree, `styles.css` wins — update
this doc to match.

## Color Palette

| Variable | Hex | Usage |
|----------|-----|-------|
| --primary | #F26419 | Brand orange — CTAs, links, accents, active nav |
| --primary-2 | #FF8A3D | Lighter orange, gradients, hovers |
| --primary-soft | #FFE0CC | Soft orange backgrounds, pills |
| --accent | #06B6A4 | Teal accent — eyebrows, kickers, AI callouts |
| --accent-soft | #C6F4EE | Soft teal backgrounds |
| --assembly | #1FA85F | Green — Assembly-related UI, vote callouts |
| --senate | #EE4B4B | Red — Senate-related UI, live indicators |
| --gold | #F2C744 | Highlights (`.hl`), badges, trust pins |
| --hero-a / --hero-b | #FF7A2F / #FFB347 | Hero/CTA gradient endpoints |
| --bg | #FFF6EC | Warm cream page background |
| --surface / --surface-2 | #FFFFFF / #FFF9F2 | Card and panel backgrounds |
| --ink / --text / --muted | #2A1D14 / #3A2A1F / #8A7160 | Text colors (warm browns) |
| --border | #F0DEC9 | 1px borders on cards, nav, inputs |
| --dark / --dark-2 | #231712 / #2E2018 | Dark sections (footer) |

Derived in `:root` from the colors above, for text that has to stay readable:
`--copy` (body copy), `--primary-ink` (orange links and small orange text),
`--primary-deep` (orange text on `--primary-soft`), `--accent-ink` (teal text). Use
`--primary` and `--accent` themselves for fills, icons and large display type.

Each accent color has a `-soft` pair for tinted backgrounds; use
`color-mix(in srgb, var(--x) N%, ...)` for in-between tints.

## Typography

- Headings / display (`--display`): Bricolage Grotesque (400–800), tight letter-spacing (-.02em)
- Body / UI (`--body`): Hanken Grotesk (400–800)
- Headline sizes use `clamp()` for fluid scaling; display type tightens to about -.04em
- Body copy is 16px or larger; nothing a visitor has to read is under 13px

## Key Rules

- Rounded corners everywhere: `--radius` (18px) for cards, `--radius-lg` (30px) for large panels and photos, `--radius-sm` (12px) for smaller elements, `border-radius:999px` for pills
- Borders are 1px `--border`, drawn as an inset shadow on cards so the lit edge can sit over them
- Shadows are warm-toned (`--shadow`, `--shadow-lift`) — never gray-blue
- Cards lift 4px on hover, with `--shadow-lift`
- Scroll-in animation: add the `.reveal` class to each card, not the grid, so they arrive one after another; `site.js` adds `.in`
- Sentence case everywhere, kickers included; no all-caps labels

## Icons

Never use emoji or text glyphs (▤ ◉ ✦ 🔐 …) as feature icons. The icon set in
`icons.svg` is adapted from Lucide v1.17 (ISC license, lucide.dev) and
remastered as duotone: strokes inherit `currentColor`; chosen detail sub-paths
(the check, the dot, the spark) use `var(--ico-accent)` as the second color.

Usage — `icons.svg` is the source of truth, but it is **inlined as a hidden
`<svg>` right after `<body>`** on every page that uses icons (index, about,
careers, security, blog). Never load it with fetch() or external
`<use href="file#id">` — both break on file:// and older Safari. When icons.svg
changes, re-sync the inlined copy on those pages. Reference symbols
same-document:

```html
<div class="ic ic-primary"><svg class="ico" aria-hidden="true"><use href="#i-bill"/></svg></div>
```

Tint plates (defined in styles.css): `.ic-primary` (orange/teal accent),
`.ic-ai` (teal/orange), `.ic-live` (red/gold), `.ic-green` (green/orange),
`.ic-gold` (gold/orange). Cards animate the plate on hover
(`scale(1.1) rotate(-5deg)` with the `--spring` easing).

Available symbols: i-bill, i-live, i-report, i-users, i-calendar, i-sparkle,
i-scale, i-bolt, i-heart, i-cycle, i-globe, i-rocket, i-bulb, i-chart-up,
i-cpu, i-pie, i-lock, i-server, i-key, i-activity, i-shield, i-target, i-bell.
Add new icons to icons.svg following the same grid/stroke/accent rules.

## Roadmap marker

Features that are designed but not shipped carry `.soon` — a gold-tinted pill
reading "Coming soon", using the same tint as `.ic-gold` so it reads as
distinct from the orange "Automated" and teal "AI-Powered" capability pills.
Use `.soon.on-dark` on dark sections. Index's feature cards use the matching
`.t-soon` tagpill variant.

Never present an unshipped capability without one. The paired copy should also
say what *does* ship today, so the section stays useful rather than aspirational.

## Nav & CTA pattern

Every page's nav closes with the same two-door pair: `.nav-login` (quiet muted
text link, existing customers) then `.nav-cta` (orange button, "Start free
trial"). The nav floats: it is clear at the top of a page and draws in to a blurred
bar once the page has moved.

Closing CTA cards pair the trial button with a demo button inside
`.cta-actions`; on `.cta-card` (the Capitol at sunset, printed in orange) the ghost button is
re-tinted (translucent white fill, white text) and both go full-width under 560px.

## Motion

The logo is a dome drawn in dots, so dots are what moves on this site. `motion.js` draws
them and runs every effect below; a page opts in with an attribute.

| Attribute | What it does |
|-----------|--------------|
| `data-dots="orb"`, `"dome"`, `"shield"` | On a `<canvas aria-hidden="true">`. The orb gathers as it loads (home, About, 404). The dome is scrubbed by its section: loose pages become the Capitol's dome (home). The shield turns gently (Security). |
| `.page-head` or `data-grid` | Squares behind a header, with sparks that run the lines and burst when two meet. |
| `data-scrub="a b"` | Sets `--p` from 0 to 1 while the element's top travels from `a` to `b` of the window's height. `"pin"` runs while a tall section passes a sticky child; `"through"` runs while the window travels down the element. CSS does the rest from `--p`. |
| `data-ink-scene` + `data-ink` | Copy that inks in word by word as its scrubbed section is read. |
| `.big`, `data-words` | A heading that arrives a word at a time. |
| `data-play` | Adds `.play` once, when the element comes into view. |
| `data-beams` + `data-beam` + `data-hub` | Lines drawn from each source into one mark. |
| `data-slider` | A thumb that slides under the pressed or active choice. |
| `data-spy` | Marks the jump link of the part being read. |

Rules:

- Motion never carries content and never changes words. `--p` defaults to its finished value
  in CSS, so a page without JavaScript shows the end state.
- Canvases draw only while they are on screen and the tab is in front.
- Everything stands still under `prefers-reduced-motion`: the guard is global in `styles.css`,
  and `motion.js` draws one finished frame.
- Cards (`.feat`, `.fcard`, `.scard` and the rest of that list in `styles.css`) share one
  surface: on hover they lift 4px and the border lights where the pointer is. A new card joins
  that list, and the one in `motion.js`, instead of getting its own hover.
- Primary buttons lean toward the pointer and carry a sheen on hover; pressing scales to .97.
- Photos sit in a `.band` that opens to full size on scroll, or drift inside a clipped frame.
- `--ease` is the standard curve; `--spring` is for icon plates and small ornaments only.
- Shadows stay stacked and warm (`--shadow`, `--shadow-lift`), never a single heavy drop.
- The trial badge ("FREE FOR 14 DAYS") is an ink stamp with a delayed thunk. Promotional
  badges use this stamped-ink language, not plain circles.
- Keyboard focus uses the global `:focus-visible` orange outline.

## Brand Assets (Logo)

The mark is an orange rounded square (`--primary`) with a dotted dome arch —
six cream dots (`--bg`), a teal apex dot (`--accent`) — over a cream baseline.

Source-of-truth files (repo root):

| File | What it is | Use |
|------|-----------|-----|
| logo-mark.svg | Vector mark, transparent rounded square | Nav/footer `<img class="mark">`, in-page use; same artwork as favicon.svg |
| logo-icon.png | 1024×1024 raster mark, transparent corners | Source for all raster derivatives |
| logo-lockup-light.png | Horizontal lockup + "Know everything." tagline, for light backgrounds | Marketing, og-image source |
| logo-lockup-dark.png | Same lockup recolored for dark backgrounds | Dark surfaces (e.g. footer-style sections) |

Derivatives regenerated from these (keep filenames stable — referenced by every
page `<head>` and possibly hot-linked externally): favicon.svg, favicon.ico,
favicon-32.png, favicon-192.png, favicon.png, apple-touch-icon.png (full-bleed
orange — iOS applies its own mask), og-image.png/.jpg (1200×630, lockup on
cream), logo.png, logo-small.png, logo-transparent.png/.svg,
logo-social-square.png/.svg, logo-x-400.png, logo-linkedin-300.png.

Usage rules:
- In the nav/footer the mark is `<img class="mark" src="logo-mark.svg" alt="" width="38" height="38">` followed by the "legisly" wordmark as text — keep `alt=""` (the link text names it).
- In both nav and footer, the badge under the wordmark (`.est`) carries the brand tagline "Know everything." — mark + wordmark + tagline echoes the horizontal lockup, in live text. Don't put the lockup PNGs in page chrome (the tagline is illegible at nav size); they're for large surfaces: og-image, decks, marketing.
- `.logo .mark` CSS uses `border-radius:21%` to match the artwork's baked corner radius so `--shadow` hugs the icon.
- Never redraw the mark with CSS; always use logo-mark.svg.
