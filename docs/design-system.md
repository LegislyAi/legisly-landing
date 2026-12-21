# Legisly Design System — Tangerine + Grotesque

For all frontend and UI work, follow the design system defined here. The
authoritative values are the `:root` variables in `styles.css`; this doc
describes how to use them. If the two disagree, `styles.css` wins — update
this doc to match.

## The idea: first light

The mark is a dome of dots with a teal one at the top. On the site those dots are glass
spheres standing over a California valley at dawn, and the product stands in that valley.
Everything follows from it:

- The page is cream and light. Color comes from the sky, the pictures and one orange button per view.
- **Teal is the AI and the top of the dome.** The teal sphere is the one thing that travels:
  down the path on How It Works, up the steps on Careers, away from the column on 404.
  Don't use teal for anything that is neither.
- Big pictures, small controls. Pictures carry the weight; type, buttons and cards stay compact.
- Show the product. A claim sits beside the part of the app that makes it true.

## Color Palette

| Variable | Hex | Usage |
|----------|-----|-------|
| --primary | #F26419 | Brand orange — accents, icons, rules, active states |
| --primary-2 | #FF8A3D | Lighter orange, gradients |
| --primary-soft | #FFE0CC | Soft orange backgrounds, pills |
| --press-a / --press-b | #D24A08 / #B93D05 | Primary button, deep enough for white words |
| --accent / --accent-soft | #06B6A4 / #C6F4EE | Teal — AI, the apex dot, check marks |
| --assembly / --assembly-soft | #1FA85F / #D5F2E0 | Assembly, Support |
| --senate / --senate-soft | #EE4B4B / #FCDEDE | Senate, Oppose |
| --gold / --gold-soft | #F2C744 / #FBEFC5 | Watch, deadlines, the trial seal |
| --hero-b | #FFB347 | Warm highlights on dark |
| --bg | #FFF6EC | Warm cream page background |
| --surface / --surface-2 | #FFFFFF / #FFF9F2 | Card and panel backgrounds |
| --ink / --text / --muted | #2A1D14 / #3A2A1F / #8A7160 | Text colors (warm browns) |
| --border | #F0DEC9 | 1px borders on inputs and tags |
| --night | #12191B | Footer and the dark foot of the security section |

Derived in `:root` from the colors above, for text that has to stay readable:
`--copy` (body copy), `--primary-ink` (orange links and small orange text),
`--primary-deep` (orange text on `--primary-soft`), `--accent-ink` (teal text),
`--green-ink` and `--red-ink`. Use the plain accents for fills and icons, never for small text.

Gradients are the brand orange as a sunrise: `--ember` for bars and numerals, `.pop` and `.hl`
for a phrase in a heading. The text gradient stops at #EF6414, the lightest orange that still
reads on cream; over the sky (`.page-head`, the hero) it is a step deeper.

## Typography

- Headings / display (`--display`): Bricolage Grotesque, 600, tight letter-spacing (-.036em to -.042em)
- Body / UI (`--body`): Hanken Grotesk (400–700)
- h1 40–68px, h2 30–46px, h3 18px, body 16px, `.lede` 17–19px; all fluid with `clamp()`
- Sentence case everywhere; no all-caps labels. Nothing a visitor has to read is under 13px
- A small label above a heading is a `.kicker` (a teal dot and orange words). In a page top it is an `.eyebrow` pill

## Key Rules

- Content is 1200px wide (`--w`) with a 24px gutter (16px on phones)
- Radii: 999px for buttons and pills, `--radius` (20px) for cards, 28–32px for panels and pictures
- Borders are 1px `--line`, drawn as an inset shadow
- Shadows are warm (`--shadow-1` resting, `--shadow-2` raised, `--shadow-3` the product window) — never gray-blue
- Buttons are 46px pills: `.btn.primary`, `.btn.ghost`, and `.btn.glass` on dark
- No `backdrop-filter`, no WebGL and no large animated blur: many office computers have no
  graphics card, and the site has to stay smooth there. Pictures are rendered ahead of time
- Scroll-in animation: add the `.reveal` class to each card, not the grid, so they arrive one after another; `site.js` adds `.in`

## What every page is built from

| Piece | What it is |
|-------|------------|
| `.page-head` with `.sky` and `.arch` | The top of a page: the valley, and the spheres of the dome opening over the heading |
| `.win` | A picture of the app in a glass edge |
| `.ui` | A small part of the app, drawn in HTML so it can move |
| `.vista` with `.still` | A valley with a still life standing in it; the two drift at different speeds |
| `.cells` | Facts in one divided panel, whose lines warm up around the pointer |
| `.cta-card` with `.peek` or `.prop` | The closing card: the valley at dusk, with the app or a still life coming in from the right |
| footer `data-wordmark` | The name set in dots that make way for the pointer |

Each page also has one scene of its own: the fan of windows on Features, the ball and its path
on How It Works, a ball for every seat on Pricing, the Capitol on About, the open vault on
Security, five pedestals with one free on Careers, the letter on Contact, the shelf on Blog,
the finished dome on Thank You and the fallen column on 404. A new page gets its own; it
doesn't borrow one.

## Pictures

All pictures are our own; see [img/CREDITS.md](../img/CREDITS.md). No stock photos.

- **App pictures** (`app-*.webp`) are the real product with a made-up firm (Blue Oak Public
  Affairs), made-up clients and public bills. Never use a customer's data. Take them again when
  the app's look changes.
- **Valleys** (`dawn-*`, `dusk-*`, `valley-*`), **spheres** and **still lifes** (`still-*`) are 3D
  renders in one set of materials and one low sun. Still lifes have a clear background, so they
  can stand in any valley.
- Every picture ships in two widths and is used with `srcset`. They are decoration and take `alt=""`.
- Anything drawn inside a picture or a `.ui` scene is `aria-hidden`; the words beside it say it.

## Icons

Never use emoji or text glyphs (▤ ◉ ✦ ★ …) as icons. The icon set in `icons.svg` is adapted
from Lucide v1.17 (ISC license, lucide.dev). The feature icons are duotone: strokes inherit
`currentColor`; chosen detail sub-paths (the check, the dot, the spark) use `var(--ico-accent)`
as the second color. The interface icons are single-color.

Usage — `icons.svg` is the source of truth, but the symbols a page uses are **inlined in a
hidden `<svg>` right after `<body>`**. Never load it with fetch() or external
`<use href="file#id">` — both break on file:// and older Safari. Copy in the symbols a page
needs, and re-copy them when icons.svg changes. Reference them same-document:

```html
<span class="ic ic-primary"><svg class="ico" aria-hidden="true"><use href="#i-bill"/></svg></span>
```

Tint plates (defined in styles.css): `.ic-primary` (orange), `.ic-ai` (teal), `.ic-live` (red),
`.ic-green`, `.ic-gold`.

Feature symbols: i-bill, i-live, i-report, i-users, i-calendar, i-sparkle, i-scale, i-bolt,
i-heart, i-cycle, i-globe, i-rocket, i-bulb, i-chart-up, i-cpu, i-pie, i-lock, i-server, i-key,
i-activity, i-shield, i-target, i-bell. The interface symbols after them in the file (i-arrow,
i-search, i-check and the rest) are for buttons and the small app scenes.

## What the site says

The product is live and people pay for it with a card, so the site sells what it does today.

- Don't mention work that isn't finished: no "coming soon", "in development" or "roadmap".
- A feature goes on the site the day it works in production, and not before.
- "Automated" (orange) and "AI-Powered" (teal) are the only capability pills.

## Nav & CTA pattern

Every page's nav closes with the same two-door pair: `.nav-login` (quiet text link, existing
customers) then `.nav-cta` (dark pill, "Start free trial"). The bar is clear over the sky and
draws in to a floating pill once the page has moved.

Closing cards pair the trial button with a demo button inside `.cta-actions`. There is one
orange button per view; a second action is `.ghost`, or `.glass` on dark.

## Motion

`motion.js` runs everything below; a page opts in with an attribute.

| Attribute | What it does |
|-----------|--------------|
| `data-arch` | The spheres over a page's top: they bob, drift apart with the scroll and lean away from the pointer. On the home page they start as the mark's dots and fly out into the arch (see "The home page's opening"); elsewhere they rise into place. |
| `data-scrub` | Sets `--p` from 0 (entering the screen) to 1 (leaving). `"tilt"` runs while the product window stands up. CSS does the rest from `--p`. |
| `data-lean` | Leans a board a few degrees toward the pointer. |
| `data-live` | Runs an element's looping animations only while it is on screen. |
| `data-play` | Starts a scene over each time it comes into view. |
| `data-avery` | The assistant, answering: the question, the dots, the words, the finished report. |
| `data-mind` | The assistant as a ball of dots that turns, becomes a page or the mark, and reaches for what it can do. |
| `data-steps` + `data-step` | Steps that take turns; the bar that fills is the clock. |
| `data-rail` | A row of cards with arrows and marks. |
| `data-count` | A number that counts up once. |
| `data-words` | A paragraph that lights up word by word as it is read. |
| `data-compare` | Two pictures under one handle. A real slider, so it works from the keyboard. |
| `data-spy` | A side list that follows the reader. |
| `data-vault` | The dial that turns shut. |
| `data-tabs` | Questions, one group at a time. |
| `data-mark` | The marks on a path that light up behind the ball. |
| `data-crew` | Pricing: a ball for every seat, and the one on the price steps. |
| `data-wordmark` | The name at the foot of the page, in dots. |

Rules:

- Motion never carries content. `--p` defaults to its finished value in CSS, so a page without
  JavaScript shows the end state and every word.
- Everything stands still under `prefers-reduced-motion`.
- Animate `transform` and `opacity` only. Loops and canvases stop while they are off screen or
  the tab is in the background. The one exception is the home page's opening, below.
- A loop that never ends moves in small steps on one 75 ms clock (`bob`, `spin`), so the browser
  redraws the scene 13 times a second instead of 60. Canvases draw at most 30 times a second.
  Without a graphics card every redraw costs the visitor's processor.
- `--ease` is the standard curve; `--spring` is for small things that land.

### The home page's opening

It plays on the first view in a tab (coming back to the home page in the same tab goes straight to the arch) and takes about 1.5 s to reach the buttons:

1. The mark lands where the headline will be (`.emblem`, its middle at `--emblem`), with the glass spheres as its dots.
2. At 0.6 s the dots fly out into the arch, sideways first so they are clear of the words before the words
   arrive. The mark rounds into a disc and fades while its bar stretches like a horizon, and one ring of light
   (`.wave`) goes out from it.
3. From 0.9 s the eyebrow, then the headline word by word, out of a blur; then the line under it, the buttons
   and the product window.

The disc's rounding and the words' blur are the only animated properties on the site other than `transform`
and `opacity`; measured in Chrome without a graphics card, the opening runs as smoothly as the one before it.
- Pressing a button scales it to .97. Keyboard focus uses the global `:focus-visible` outline.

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
- Never redraw the mark with CSS; always use logo-mark.svg. The one exception is the home page's opening, where the dots have to fly: there the tile and its bar follow logo-mark.svg's own proportions (21% corners, the bar 62.5% of the way down) and the dots are the glass spheres.
