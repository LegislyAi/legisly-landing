# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Static marketing site for Legisly (legisly.ai) — AI legislative intelligence for California lobbying firms. Plain HTML/CSS with two shared vanilla-JS files and a few small inline snippets. No build system, no package.json, no tests, no framework.

## Development

There is no build or lint step. Preview locally with:

```bash
python3 -m http.server 8000
```

Deployment is GitHub Pages from `main` (CNAME → legisly.ai). Merging to `main` publishes the site.

## Architecture

- **Each page is a standalone HTML file** (index, features, pricing, how-it-works, about, faq, contact, blog, careers, security, privacy, terms, thank-you, 404). There are no includes or templating: the nav and footer **markup** is duplicated in every page, so a change to either must be replicated across all of them. Shared *behaviour* is not duplicated — it lives in `site.js`.
- **site.js** is loaded with `defer` by every page and owns the mobile-nav toggle, the IntersectionObserver `.reveal` animation (it adds `.js` to `<html>`, and only then are `.reveal` elements hidden beforehand), and the hand-off links into the product app. Page-specific scripts (the legal-page TOC scroll-spy and back-to-top in privacy/terms) stay inline in those pages.
- **motion.js** is loaded with `defer` after site.js by every page and owns everything that moves beyond the reveals: the spheres over a page's top, the product window, the assistant's answer, the small app scenes, the drawn dots. Pages opt in with `data-` attributes, listed under "Motion" in docs/design-system.md. It carries no content: without it, or with reduced motion, every page reads the same standing still. Plain 2D canvas and CSS transforms only — no WebGL and no `backdrop-filter`, so the site stays smooth on computers without a graphics card.
- **img/** holds the pictures (WebP, two widths each, used with `srcset`): screens of the real app with a made-up firm, and our own 3D renders. No stock photos. `img/CREDITS.md` says how each was made. Pictures are decoration and take `alt=""`.
- **What the site may say:** the product is live, so pages describe only what works in production and never mention features that are still being built. See "What the site says" in docs/design-system.md.
- **styles.css** is the shared stylesheet for all pages and the source of truth for the design system ("Tangerine + Grotesque"); all design tokens live in its `:root` block. Page-specific styles go in an inline `<style>` block in each page's `<head>`.
- **Product app hand-off:** the app lives at `https://app.legisly.ai` (`/auth/register`, `/auth/login`). `APP_ORIGIN` in `site.js` is the single source of truth — change it there on a domain move. Every CTA still ships a working absolute `href` in markup as the no-JS fallback; `site.js` only decorates it. Mark up links as `data-app="register|login"`, optionally with `data-plan="core|intelligence|team"`, `data-cycle="monthly|yearly"` and, for Team, `data-seats` for pricing preselection (the pricing page's cycle switch and seat picker set the last two), and GET forms as `data-app-form="register"`. Attribution (`utm_*`, `gclid`, plus a `ref` naming the page) is merged in automatically, and inbound ad UTMs win over the site's own defaults.
- **Live sale:** `site.js` asks the app's API (`API_ORIGIN`, `https://api.legisly.ai`) for the sale for everyone that is live (`/api/v1/billing/offers/current`), waiting at most 1.5 s. When there is one it fills the hidden `[data-sale]` bar (index and pricing) and dispatches `legisly:sale`, on which pricing.html draws its cards again. A card the sale covers (its plan, the billing period on show and, for Team, the seat count picked) has the price while the sale lasts with the regular one struck through, and the line under it says what each bill comes to, for how long, and what it goes back to. The amounts come from the same numbers as the regular prices and round as the app does. With no sale, a failure or a slow answer, the pages keep their static prices. An `?offer=<word>` on any page rides along to sign-up, where the app applies that offer.
- **Team's seat prices:** Team is priced by seat count, and the per-seat amounts are written once, on the rows of the seat table in `pricing.html` (`data-from` is the first seat count a row covers; `data-monthly` and `data-yearly` are dollars per seat per month and per year). The seat picker works the card's price, its note and the cheaper-count line out from those rows, so a price change is made there and nowhere else on the page. The amounts have to match what Stripe charges: from the app repo's `services/api`, `python -m app.ops.billing_prices page <file or URL>` checks them.
- **Nav CTAs:** every page's nav ends with the same pair — a quiet `.nav-login` text link and the dark `.nav-cta` "Start free trial" pill.
- **Forms:** the contact form and the blog newsletter POST to Formspree (`https://formspree.io/f/mdalewlb`) with a hidden `_next` redirecting to thank-you.html. The homepage signup is **not** Formspree — it is a native `method="get"` form pointed at the app's register route, so the typed email arrives as `?email=` with no JS involved.
- **Brand assets:** `logo-mark.svg` (vector mark, used in nav/footer of every page) and `logo-icon.png`/`logo-lockup-*.png` are the logo sources; every other logo/favicon/og-image file is a derivative regenerated from them — keep filenames stable (referenced in every page `<head>` and possibly hot-linked externally). See "Brand Assets" in docs/design-system.md.
- **Icons:** `icons.svg` is an SVG sprite (Lucide-derived, ISC; duotone feature icons and single-color interface icons; no emoji/glyph icons). The symbols a page uses are **inlined after `<body>`** on that page and referenced with `<use href="#i-name">` — never loaded via fetch or external `use` (breaks on file:// and older Safari). When icons.svg changes, re-sync the inlined copies. See "Icons" in docs/design-system.md.
- **Demo booking:** the Calendly link (`https://calendly.com/legislyca/legisly-demo?month=2026-06`) appears in the hero CTA (index), features nav CTA, contact info card, index CTA card, and every footer's Product column — always with `target="_blank" rel="noopener"`.
- **Not part of the live site:** `retro.css` (previous design, referenced by no page), `legisly-landing new.html`, and `hero-options-preview.html` (self-contained design explorations).

## Design system

For all frontend and UI work, follow the design system in docs/design-system.md. If it ever disagrees with `styles.css`, the `:root` variables in `styles.css` win — update the doc to match.

Key conventions: Bricolage Grotesque for headings (`--display`), Hanken Grotesk for body (`--body`), orange `--primary` (#F26419) as the brand color, warm cream backgrounds, teal `--accent` only for the AI and the apex dot, rounded corners via `--radius`, and warm-toned (never gray-blue) shadows via `--shadow-1`/`-2`/`-3`.
