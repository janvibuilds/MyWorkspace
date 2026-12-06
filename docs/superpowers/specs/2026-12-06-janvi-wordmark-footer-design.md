# Design: JANVI image wordmark → footer, old hero removed

**Date:** 2026-12-06 · **Size:** small change · **Approach:** A (approved by user)

## Intent

The user wants the liquid kinetic text "JANVI" (currently below the navbar) removed and replaced by her new image wordmark — `C:\Users\ASUS\Downloads\grid-shaper-31x7.png` (bold black "JANVI" on a light-gray grid background) — living in the **footer**. The liquid cursor effect must stay "same as before", the interaction sound must be upgraded to match the vibe, and the image must adapt to the portfolio's light/dark themes.

## Goals

- Old text hero (`Hero` + `KineticName`) removed from below the navbar; pixel-grid Banner moves up to sit directly below the navbar.
- New JANVI section built from the user's image, placed in the footer above the existing copyright/GitHub links.
- Liquid distortion effect on the image, reusing the existing `LiquidFilter` SVG filter, driven by cursor proximity like today.
- Click/tap still triggers a wave animation + sound.
- Sound redesigned: deeper, slower, more resonant liquid "bloop" with a longer watery tail (replacing the current bright, quick plink) to match the bold liquid-metal wordmark.
- Image renders correctly in both light and dark themes.

## Non-goals

- No WebGL/canvas shader (approach B rejected by user).
- No changes to other sections, content constants, or the rest of the footer.
- No editing/retouching of the source PNG.

## Approaches considered

| # | Approach | Decision |
|---|----------|----------|
| A | Reuse existing `LiquidFilter` SVG displacement on the `<img>`; theme via CSS blend modes; re-synthesize the WebAudio sound | **Chosen** — faithful to "same as before", reuses tested code, zero new dependencies |
| B | Canvas/WebGL fluid shader on the image | Rejected — heavier, new failure modes, deviates from "same as before" |

## Decisions (as agreed)

- **Placement:** new component rendered inside `src/components/sections/footer.tsx`, above the copyright block, inside the same max-w-3xl column. `Hero` import removed from `src/app/page.tsx`.
- **Asset:** image copied to `public/janvi-wordmark.png` (original kept in Downloads untouched).
- **Component:** new client component `src/components/sections/janvi-wordmark.tsx`:
  - `<img>` with `filter: url(#liquid)`; a single-element proximity loop sets displacement intensity from cursor distance (no per-letter springs — the image is one block).
  - Click / tap → gentle wave (staggered vertical bounce + squash of the whole mark) and sound, honoring `prefers-reduced-motion`.
  - Reuses `LiquidFilter` (moved from `src/components/hero/` to `src/components/ui/` since `hero/` is being deleted).
- **Theme handling (my call):** CSS blend modes — light mode: `mix-blend-mode: multiply` (gray background blends into the page background); dark mode: `invert(1)` + `mix-blend-mode: screen` (letters turn white, background disappears). Auto-adapts to `next-themes` switches, no asset variants needed. If blend edges look off on the dashed-border column, fall back to a preprocessed transparent-background PNG.
- **Sound (my call):** keep the existing synth architecture (body drop + sparkle + noise through a lowpass), retune it: body sine starting ~420 Hz falling to ~110 Hz over ~0.55 s, longer lowpass tail, quieter sparkle, slightly softer attack — a deep, rounded "bloop" instead of a bright "plink". Same triggers as before (click/tap).
- **Cleanup:** delete `src/components/hero/hero.tsx` and `src/components/hero/kinetic-name.tsx`; move `liquid-filter.tsx` to `src/components/ui/`.

## Constraints

- No new dependencies; Next.js 16 / React 19 / Tailwind 4 / motion / next-themes only.
- Sound must stay gesture-gated (WebAudio starts on user interaction, as today).
- `prefers-reduced-motion` respected, `aria-label="JANVI"` preserved for accessibility.

## Verification

- `npm run lint` and `npm run build` pass.
- Visual: `npm run dev` → banner directly below navbar; footer shows the wordmark above copyright; toggle theme in both modes — gray grid background invisible against page background; hover distorts the mark; click plays the deep bloop and waves the mark.
