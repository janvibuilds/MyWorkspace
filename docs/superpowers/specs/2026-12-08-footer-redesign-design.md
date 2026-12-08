# Design: Footer redesign (reference-driven JANVI mark, CTA row, three columns, bottom bar)

**Date:** 2026-12-08 · **Size:** small change · **Approaches:** in-column mark (A), static mark + subtle reveal, `.btn` CTA, font-text brand, always-dark footer — all approved by user

## Intent

Completely replace the existing footer (`src/components/sections/footer.tsx`) with the composition of the attached reference (`public/Minimalist Janvi Portfolio Footer.png`): a large centred JANVI mark flanked by thin hairlines, a CTA row, a three-column link area, and a bottom bar — looking like a natural extension of the current portfolio. The current portfolio remains the source of truth; no new design system, no global theme change, no other section touched.

## Goals

- **Mark graphic:** the uploaded abstract JANVI graphic **exactly as it appears in the reference** — crop the glyph region (bbox ≈ `[541,97,1146,199]` of the 1672×941 PNG; final dims recorded by the extraction script), convert white-on-dark to **white with a luminance-derived alpha channel** (smooth anti-aliased edges, no fringe), colour forced to white → new asset `public/janvi-mark-footer.png`. No grid background, no baked-in side lines, original proportions — never font-recreated, distorted, cropped, or stretched (intrinsic `width`/`height` attributes + `h-auto` so the aspect ratio is locked to the PNG's).
- **Mark sizing:** `w-[44%] max-w-[330px]` of the 768px column ≈ **330px = 44% of container** (spec's 40–45% / ≤560px under Option A); proportional scale on mobile (44% of the viewport-width column). Thin horizontal `h-px flex-1 bg-white/10` hairlines fill the space on both sides; generous breathing space above/below (`px-4 pt-10 pb-8`).
- **Reveal:** subtle `motion/react` fade + ~8px rise on the mark row (`whileInView`, `once`, ~0.7s ease-out), **skipped entirely under `useReducedMotion()`** — animation never distorts the graphic (user ruling: static mark, no liquid cursor).
- **CTA row:** `h2` **"Have something worth building?"** (`text-2xl font-semibold text-white/90`, site heading style) with `p` **"I'm always open to interesting projects, collaborations, and conversations."** (`text-sm text-white/50`) on the left; existing **`.btn`** "Let's talk ↗" on the right (same row ≥640px, stacked below on mobile), `href="#contact"`.
- **Three columns** (`grid grid-cols-1 gap-6 sm:grid-cols-3 px-4 pb-10`; ≥640px: 3-across with `border-l border-white/10` dividers between columns; <640px: stacked with `border-t border-white/10` hairlines):
  1. **Brand** — `JANVI` as **font text** (`text-lg font-semibold`, navbar style) · "Full Stack / Blockchain Engineer" · "Building products at the intersection of software, blockchain, and design."
  2. **Explore** — About `#about`, Experience `#experience`, Projects `#projects`, Technical Stack `#skills`, Gallery `/gallery`, Contact `#contact` (exactly these six; all verified to exist).
  3. **Connect** — from `SOCIAL_LINKS` (`constants/data.ts`, same source as navbar): GitHub `https://github.com/janvibuilds` and LinkedIn `https://linkedin.com/in/janvibuilds` external (`target="_blank" rel="noopener noreferrer"`, nav pattern), Email → `SOCIAL_LINKS.email` (existing Gmail-compose URL, also new tab), Resume → `/resume` route (same tab).
  - Column labels use the site eyebrow style: `text-[11px] uppercase tracking-[0.18em] text-white/40`, headings as `h3`, links in `ul`/`li` (`text-sm text-white/80 hover:text-white`, global underline-on-hover applies).
- **Bottom bar** after a thin `border-t border-white/10` divider: left `© 2026 Janvi. All rights reserved.` (rendered dynamically as `© {new Date().getFullYear()} {ABOUT_ME.name}. All rights reserved.` — same pattern as the old footer, produces this exact string today) · centre `Open to interesting conversations.` · right **`Back to top ↑`** real `<button type="button">` using the exact `scroll-to-top.tsx` pattern (`useLenis` from `lenis/react` → `lenis.scrollTo(0, { duration: 1.5 })`, `window.scrollTo({ top: 0, behavior: "smooth" })` fallback). Stacked and centred <640px, three-part row ≥640px.
- **Always-dark footer (both themes):** `bg-black` (dark theme's `--background` is `0 0% 0%` → seamless; light theme gets a deliberate dark block) with fixed off-white/grey text — `text-white/90` primary, `/80` links, `/50` secondary, `/40` muted — and `bg-white/10` hairlines. This is the coherent reading of spec §7 ("off-white primary text, muted grey secondary") and makes the white mark theme-proof (approved decision). **`.btn` needs no overrides:** light theme renders its white pill with black text, dark theme its standard `.dark` pill — both correct on black.
- **Semantics/a11y:** `<footer>` → `h2` CTA → `h3` column headings → `ul`/`li` links; mark `alt="Janvi"`; hairlines `aria-hidden`; back-to-top keyboard-operable with visible text label; focus outlines untouched; reduced-motion respected.
- **Responsive:** no horizontal overflow at any width; mark scales proportionally; CTA/columns/bottom-bar flip between stacked and row layouts at 640px (site's `sm` breakpoint, same as other sections).

## Non-goals

- No changes to `page.tsx`, any other section, navbar, command palette, `globals.css`, or the global theme; no new dependencies (`motion/react` and `lenis/react` already installed).
- `janvi-wordmark.tsx` and `public/janvi-wordmark.png` become unused by this change — **left completely untouched** (user's uncommitted files, never staged/deleted).
- No liquid cursor effect on the mark (strict "do not distort" reading), no gradients, glassmorphism, bright colours, heavy shadows, rounded cards, or extra animation.

## Approaches considered (decided with user)

| # | Decision | Options | Choice |
|---|----------|---------|--------|
| 1 | Mark placement | **A** = stay inside existing `max-w-3xl` dashed column (mockup A) · **B** = full-bleed outside column | **A** — no `page.tsx` structural change; mark ≈ 330px = 44% of container |
| 2 | Mark behaviour | static + subtle viewport reveal · liquid cursor distortion | **static + subtle reveal** — "do not distort" is absolute |
| 3 | CTA button | existing `.btn` · plain underlined text link (reference) · outlined pill | **`.btn`** — consistency with the Contact section |
| 4 | Brand-column mark | same graphic small · **font text** · omit | **font text** — lighter, matches navbar `JANVI` |
| 5 | Light-theme mark | **always white on dark backdrop** · theme-aware recolor · dark mark, no backdrop | **always white on dark** → implemented as an always-dark footer |

## Decisions (as agreed)

- **Files:** rewrite `src/components/sections/footer.tsx` in place (becomes `"use client"` — required for the `motion/react` reveal and `useLenis`); add `public/janvi-mark-footer.png`; extraction via the existing untracked `.crop-ref.mjs` (updated for the alpha ramp); verification via new untracked `.verify-footer.mjs`. **No other source file changes.**
- **Copy:** exact strings as listed under Goals (CTA heading/text/button, brand blurb, bottom-bar texts, column labels/link names).
- **Layout skeleton:** `footer` (`border-t border-white/10 bg-black text-white/90`) → mark row (hairline · `motion` reveal · hairline) → CTA row (`flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between px-4 pb-10`) → 3-column grid → bottom bar (`border-t border-white/10 px-4 py-5`).
- **Commits (explicit paths only, after approval):** ① design doc ② `public/janvi-mark-footer.png` ③ `src/components/sections/footer.tsx`. Verify script stays untracked (repo convention).
- **Gates (carried rulings):** lint unavailable repo-wide (pre-existing, reported) → `npx tsc --noEmit` + `npm run build` + `.verify-footer.mjs`; user's pre-existing modified/untracked files never staged.

## Constraints

- Exact copy strings; links only from sections that exist and `SOCIAL_LINKS` — never invent URLs.
- Footer-local classes only (fixed dark-theme-appropriate colours); no `globals.css` edits, no raw hex beyond Tailwind's `black`/`white` + opacity utilities.
- File footprint: 1 modified source file + 1 new PNG + 1 design doc; `.crop-ref.mjs` and `.verify-footer.mjs` untracked.

## Verification

- `.verify-footer.mjs` (puppeteer-core against the running dev server, same skeleton as `.verify-skills.mjs`):
  - exactly **one** `<footer>` (complete replacement, no second footer);
  - mark `img` loaded (`naturalWidth > 0`), rendered aspect within 1% of the PNG's natural aspect (no distortion), width 44% ±3 of the column at desktop and proportional at 375px; two 1px hairlines present;
  - CTA exact texts, `.btn` href `#contact`; Explore = exactly 6 links with the exact hrefs, every `#…` target exists in the DOM, `/gallery` and `/resume` return 200; Connect = 4 links matching `SOCIAL_LINKS`, externals carry `target="_blank"` + `rel` containing `noopener`;
  - bottom bar exact 3 strings; back-to-top click → `scrollY ≈ 0` after 2s (Lenis);
  - CTA/columns/bottom-bar stacked <640px, side-by-side ≥640px; column dividers (`border-left`) present only ≥640px; `document.scrollWidth ≤ innerWidth` at 375px;
  - reveal leaves the mark at `opacity: 1`; under `prefers-reduced-motion` emulation the mark is visible with no animation; zero console errors;
  - screenshots desktop/tablet/mobile × light/dark for eyeballing against the reference and neighbouring sections.
- `npx tsc --noEmit` and `npm run build` pass.
- Eyeball screenshots side-by-side with `public/Minimalist Janvi Portfolio Footer.png` and the neighbouring sections; `git status` shows only this footprint beyond the user's pre-existing files.
