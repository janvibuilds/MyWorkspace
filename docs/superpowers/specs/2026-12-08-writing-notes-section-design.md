# Design: Writing / Notes section below featured projects

**Date:** 2026-12-08 · **Size:** small change · **Approach:** A on all three decisions (approved by user)

## Intent

Add a new **Writing / Notes** section to the single-page portfolio, placed directly below the featured Projects section. It gives the site an editorial surface: a small intro plus three placeholder article cards that link out to `https://dev.to/janvibuilds`. The section must integrate seamlessly with the existing site — same tokens, fonts, dashed-border language, spacing — and must not change the visual identity of any existing section.

## Goals

- Editorial intro: eyebrow `WRITING / NOTES`, heading `Things I'm building and figuring out.`, description `Notes on products, engineering, Web3 and the details in between.` — minimal, not competing with the hero.
- Three article cards, data-driven (content lives in constants, not in the UI), in a responsive grid: **3 columns desktop / 2 tablet / 1 mobile**.
- Each card: large landscape image, small uppercase category label overlaid on the image, article title, short muted description, thin horizontal divider, then a bottom action row with arrow icon + "Read article" + publication date.
- Interactions: subtle image zoom on hover, arrow slides right, border transitions to the existing accent (`--border-hover` green), entire card clickable, smooth transitions only — no distracting animation.
- Visual: minimal borders, dark surfaces from existing tokens, clean typography, no excessive rounding, no gradients, no shadows.
- Accessibility: semantic HTML (`section`/`article`/`h2`/`h3`), keyboard focus visible around the whole card, alt text from data, `prefers-reduced-motion` respected.
- Consistency: works in both light and dark themes.

## Non-goals

- No changes to hero, projects, experience, skills, testimonials, navbar, command palette, footer, or any other existing section.
- No article detail routes — cards link out to dev.to for now (href is a data field, swappable later).
- No new dependencies, no `next.config.ts` changes, no new fonts, colors, gradients, or shadows.
- No redesign of the site's layout or the `max-w-3xl` column.

## Approaches considered

| # | Decision | Options | Choice |
|---|----------|---------|--------|
| 1 | Card separation | **A** = each card has its own thin border + gap, border transitions to `--border-hover` on hover · **B** = flush `divide-dashed` grid like `testimonials.tsx` | **A** — the requested border/accent transition needs a real border; the reference frames each card distinctly |
| 2 | Photo sourcing | **A** = curate + download three warm editorial photos into `public/articles/` · **B** = hotlink Unsplash (requires `next.config.ts` remote patterns) | **A** — no config change, faster, images can't rot; exact photos shown to user before finalizing |
| 3 | Intro form | **A** = site's standard header-bar pattern carrying eyebrow/heading/description · **B** = taller standalone editorial block like the reference's big headline | **A** — B would compete with the hero, explicitly ruled out |

## Decisions (as agreed)

- **Placement:** `<Writing />` inserted in the `sections` array of `src/app/page.tsx` immediately after `<Projects …>` (before `<Skills />`); the existing loop auto-wraps it in a `SectionSeparator`. Section root: `<section id="writing">`.
- **Data:** new `src/app/constants/articles.ts`, re-exported from `data.ts` (same pattern as `PROJECTS`). Shape per article: `category`, `title`, `description`, `date`, `href`, `image`, `alt`. All three `href`s start as `https://dev.to/janvibuilds` (opened in a new tab with `rel="noopener noreferrer"`, like the existing project links).
- **Components (reusable, data separate from UI):**
  - `src/components/sections/writing.tsx` — section, header bar, grid; maps over the articles constant.
  - `src/components/ui/article-card.tsx` — presentational card component (no state, no `"use client"` needed).
- **Intro header bar:** same pattern as other sections (`px-4 border-b border-dashed border-border`): eyebrow `text-[11px] uppercase tracking-[0.18em] text-muted-foreground`, `h2` at the site's standard `text-2xl font-semibold`, description `text-sm text-muted-foreground`.
- **Grid:** `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4`; cards stretch to equal height (`flex flex-col h-full`).
- **Card:** `group relative flex flex-col h-full rounded-[var(--radius)] border border-border bg-muted/40 transition-colors duration-300 hover:border-border-hover` (no shadows).
- **Image:** wrapper `relative aspect-[16/10] overflow-hidden`; `next/image` with `object-cover`, `group-hover:scale-105 transition-transform duration-500 ease-out` and `motion-reduce:transform-none`.
- **Category label:** absolute over image (top-left), badge-style chip: `border border-border bg-background/80 backdrop-blur-sm px-2 py-1 text-[10px] uppercase tracking-widest`.
- **Text block:** `h3` title `text-base font-medium`, description `text-sm text-muted-foreground`.
- **Action row:** `border-t border-dashed border-border px-4 py-3` — left: lucide `ArrowRight` (`w-4 h-4 group-hover:translate-x-1 transition-transform duration-300 motion-reduce:transition-none`) + `Read article` (`text-sm`); right: date (`text-xs text-muted-foreground`, wrapped in `<time>`). Site's date style: `Dec 2026`.
- **Whole card clickable:** stretched-link pattern — `<article>` with an inner `<a>` covering the card via `after:absolute after:inset-0`; keyboard focus rings drawn on the card via `focus-within` outline in `--link` color.
- **Photos (my call):** three warm, editorial, non-generic photos curated from Unsplash, downloaded to `public/articles/` (~1200px wide JPEG), visually verified by me and shown for sign-off before finalizing. Suggested subjects: (1) warm desk/notebook product-planning scene, (2) hands-on payments/mobile or focused engineering scene with warm light, (3) design sketches/sticky-notes/UX detail scene. No AI-generated imagery, no blue "tech stock" clichés.
- **Command palette / navbar:** left untouched — keeps the footprint to "one new section only".
- **Placeholder dates:** `Dec 2026`, `Nov 2026`, `Oct 2026`.

## Constraints

- No new dependencies; Next.js 16 / React 19 / Tailwind 4 only.
- All colors from CSS tokens (`border`, `border-hover`, `muted`, `muted-foreground`, `background`, `link`) — no raw hex values.
- File footprint: 3 new source files (section, card, data) + 1 import/line in `page.tsx` + 1 re-export line in `data.ts` + 3 images in `public/articles/`.
- Existing sections must remain byte-for-byte unchanged.

## Verification

- `npm run lint` and `npm run build` pass.
- `npm run dev` → section renders directly below featured projects, above technical skills, with `SectionSeparator`s intact.
- Breakpoints: 3 equal cards ≥1024px, 2 columns at ~768px, 1 column ≤640px; card heights equal within each row.
- Hover: image zooms subtly, arrow slides right, border turns green accent; click anywhere on a card → dev.to in a new tab.
- Keyboard: Tab reaches each card, focus outline visible around the whole card; screen reader reads heading → article title → link.
- Both themes (light/dark) look native; all other sections render exactly as before.
