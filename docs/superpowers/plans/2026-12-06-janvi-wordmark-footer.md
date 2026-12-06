# JANVI Wordmark Footer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the old kinetic text JANVI hero and render the user's new image wordmark in the footer with the same liquid cursor effect, a retuned deep-bloop sound, and theme-aware blending.

**Architecture:** Delete the `hero/` components and free up `LiquidFilter` (SVG displacement filter), then build a new client component `JanviWordmark` that applies that filter to an `<img>` of the wordmark, drives distortion from cursor proximity in a single rAF loop, plays a re-synthesized WebAudio bloop on click/tap, and uses CSS blend modes so the PNG's gray background disappears in both themes. The component is mounted above the copyright in the footer.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, `motion` (animation), `next-themes` (class-based dark mode).

**Spec:** `docs/superpowers/specs/2026-12-06-janvi-wordmark-footer-design.md`

## Global Constraints

- **No new dependencies.** The project has no test runner and the spec forbids new deps; verification is `npm run lint` + `npm run build` + a dev-server checklist (no unit tests).
- **Sound params (exact, from spec):** body sine 420 Hz → 110 Hz exponential ramp over 0.55 s; lowpass 3200 Hz → 500 Hz over 0.55 s, Q 1.5; sparkle triangle quieter (gain ≤ 0.06) and shorter than body; noise bandpass 2400 → 800 Hz over ~0.08 s, gain ≤ 0.12; master gain 0.5; whole synth wrapped in try/catch; AudioContext created/resumed only on user gesture (click/tap).
- **Blend classes (exact):** light mode `mix-blend-multiply`; dark mode `dark:invert dark:mix-blend-screen`.
- **Reduced motion:** `prefers-reduced-motion: reduce` disables the wave animation and pointer-driven motion, same as the old component.
- **Accessibility:** wrapper keeps `aria-label="JANVI"`; the `<img>` is `alt=""` (decorative) — the text alternative comes from the wrapper.
- **Filter availability:** `filter: url(#liquid)` must never reference a missing filter — `LiquidFilter` is rendered inside `JanviWordmark` itself (id stays `liquid`).
- **Dark mode wiring (already in repo):** `globals.css` line 3 `@variant dark (&:where(.dark, .dark *))` + `ThemeProvider attribute="class"` — `dark:` classes work as-is; do not change theme config.

## Review Focus

1. **Gray PNG background visible as a bright box** — after Task 3, in BOTH themes the grid background must be indistinguishable from the page background; if dark mode shows a faint rectangle, apply the documented fallback (brightness tweak on the dark variant) and re-check. Pinned by Task 3 Step 3 checklist items 1–2.
2. **Image disappears entirely** — a CSS `filter: url(#liquid)` with a missing/unmounted filter id hides the element in some browsers; Task 2 builds the component so `LiquidFilter` renders in the same tree, and Task 3 checklist item 5 confirms the mark renders on first paint. Pinned by Task 3 Step 3.
3. **Sound never plays or throws** — WebAudio must be created/resumed inside the click handler and stay inside try/catch (autoplay policy); Task 2 Step 2 pins the params, Task 3 checklist item 3 confirms an audible bloop on click in Chrome. Pinned by Task 3 Step 3.
4. **Reduced-motion users still get animation** — wave and rAF distortion must be gated on the media query; Task 2 Step 2 includes the gate in the component spec, Task 3 checklist item 4 confirms no wave with the emulation on. Pinned by Task 3 Step 3.
5. **Homepage structure broken by hero removal** — removing `Hero` from the sections array must not disturb the separator/key pattern or leave an empty slot; Task 1 checklist confirms banner is the first section under the navbar and build passes. Pinned by Task 1 Step 3.

---

### Task 1: Remove old hero, relocate LiquidFilter

**Files:**
- Modify: `src/app/page.tsx` (remove `Hero` import, usage, and the `// Liquid kinetic JANVI` comment)
- Delete: `src/components/hero/hero.tsx`, `src/components/hero/kinetic-name.tsx`
- Move: `src/components/hero/liquid-filter.tsx` → `src/components/ui/liquid-filter.tsx` (content unchanged)

**Interfaces:**
- Consumes: nothing
- Produces: `src/components/ui/liquid-filter.tsx` exporting `default function LiquidFilter({ intensity, offsetX, id = "liquid" }: { intensity: React.RefObject<number>; offsetX: React.RefObject<number>; id?: string })` — unchanged signature; Task 2 imports it via `@/components/ui/liquid-filter`.

- [ ] **Step 1: Edit `src/app/page.tsx`** — delete the `import Hero from "@/components/hero/hero";` line, the comment line `// Liquid kinetic JANVI — between the navbar and the pixel grid`, and the `<Hero key="hero" />` entry in the `sections` array.
- [ ] **Step 2: Delete `src/components/hero/hero.tsx` and `src/components/hero/kinetic-name.tsx`; move `liquid-filter.tsx` into `src/components/ui/`** (use `git mv src/components/hero/liquid-filter.tsx src/components/ui/liquid-filter.tsx` so history is preserved; the `hero/` directory then disappears).
- [ ] **Step 3: Verify** — run `npm run lint` (Expected: no new errors) and `npm run build` (Expected: build succeeds; no other file imports the deleted components).
- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "remove kinetic JANVI hero, relocate LiquidFilter to ui"
```

---

### Task 2: JanviWordmark component + asset

**Files:**
- Create: `public/janvi-wordmark.png` (copy of `C:\Users\ASUS\Downloads\grid-shaper-31x7.png`)
- Create: `src/components/sections/janvi-wordmark.tsx`

**Interfaces:**
- Consumes: `LiquidFilter` from `@/components/ui/liquid-filter` (Task 1's signature above)
- Produces: `export default function JanviWordmark(): React.JSX.Element` — no props; Task 3 mounts it in the footer.

- [ ] **Step 1: Copy the asset** — run `cp "C:/Users/ASUS/Downloads/grid-shaper-31x7.png" public/janvi-wordmark.png` and confirm the file exists in `public/`.

- [ ] **Step 2: Create `src/components/sections/janvi-wordmark.tsx`** (`"use client"`). The component contains:
  - **Markup:** a wrapper `<span>` (or `<span role="img" aria-label="JANVI">`) with `className="relative inline-block select-none cursor-pointer"`, containing `<LiquidFilter intensity={intensity} offsetX={offsetX} />` and one `<img src="/janvi-wordmark.png" alt="" aria-hidden="true" className="w-full mix-blend-multiply dark:invert dark:mix-blend-screen will-change-transform" />` wrapped in a `motion.img` (or a `motion.span` wrapper) so it can be animated.
  - **Refs/state:** `intensity: React.RefObject<number>` and `offsetX: React.RefObject<number>` refs (init 0), `audioCtxRef`, `imgRef`, `rafRef`, cursor tracking (`{x, y, inside, has}`), same listener wiring as the deleted `kinetic-name.tsx` (pointermove/pointerleave on the wrapper, skip `pointerType === "touch"`).
  - **rAF loop:** compute distance from cursor to the image's center (via `getBoundingClientRect`), `prox = max(0, 1 - dist / 240)`, smoothstep, lerp `intensity.current += (target - intensity.current) * 0.08`, set `offsetX.current = cursor.x`; skip all motion when `prefers-reduced-motion: reduce` matches (read via `matchMedia` each tick, as the old code did). Render `filter: url(#liquid)` on the image via inline style (the `url(#liquid)` reference — note `LiquidFilter` must be rendered in this same component).
  - **Wave (click/tap):** `onClick` (and `onPointerDown` for touch) → if not reduced-motion: `playBloop()` then `animate(imgRef, { y: [0, -14, 0], scaleY: [1, 0.94, 1], scaleX: [1, 1.03, 1] }, { duration: 0.6, times: [0, 0.35, 1], ease: [0.36, 0.66, 0.28, 1] })` using `motion/react`'s `animate`.
  - **`playBloop()`:** retuned synth per Global Constraints — body sine 420→110 Hz / 0.55 s; lowpass 3200→500 Hz / 0.55 s / Q 1.5; sparkle triangle at gain ≤ 0.06 decaying faster than body; bandpass noise 2400→800 Hz / ~0.08 s / gain ≤ 0.12; master gain 0.5; all inside try/catch; create/resume `AudioContext` only inside this call. Remove the old bright-plink values (660→160 Hz body, 1320→520 Hz sparkle, 4200→700 Hz lowpass).

- [ ] **Step 3: Verify** — run `npm run lint` (Expected: passes) and `npm run build` (Expected: succeeds).

- [ ] **Step 4: Commit**

```bash
git add public/janvi-wordmark.png src/components/sections/janvi-wordmark.tsx
git commit -m "add JanviWordmark component with liquid filter and deep bloop sound"
```

---

### Task 3: Footer integration + visual verification

**Files:**
- Modify: `src/components/sections/footer.tsx` (import `JanviWordmark`, render it as the first child of `<footer>`, above the copyright `<p>`)

**Interfaces:**
- Consumes: `JanviWordmark` default export from `@/components/sections/janvi-wordmark` (Task 2)
- Produces: footer renders wordmark block above `© {year} {name}`; no signature changes.

- [ ] **Step 1: Edit `src/components/sections/footer.tsx`** — add `import JanviWordmark from "@/components/sections/janvi-wordmark";` and place `<JanviWordmark />` as the first element inside `<footer className="text-center py-6">`, separated from the copyright by a small margin (e.g. `<div className="mb-4">` wrapper or direct sibling with `mt` handled by footer padding — keep the footer's existing centered layout).

- [ ] **Step 2: Verify** — run `npm run lint` (Expected: passes) and `npm run build` (Expected: succeeds).

- [ ] **Step 3: Visual verification** — run `npm run dev`, open `http://localhost:3000`, and confirm the checklist:
  1. Light theme: footer wordmark's gray grid background is invisible against the page background (blends via `multiply`)
  2. Dark theme (toggle in navbar): letters render white/light, no bright gray rectangle (via `invert + screen`); if a faint rectangle is visible, apply fallback `dark:brightness-[0.9]` to the image and re-check both themes
  3. Click/tap the mark: plays the deep "bloop" (lower, longer than the old plink) and the mark bounces once
  4. With OS reduced-motion enabled (devtools rendering emulation): no bounce, no hover distortion, sound still plays on click
  5. Wordmark is visible on first paint (no blank spot — filter id resolves)
  6. Top of page: banner sits directly below the navbar (old hero gone); footer layout otherwise unchanged (copyright + GitHub link still below the mark)
  7. `aria-label="JANVI"` present on the wrapper (inspect element)

- [ ] **Step 4: Commit**

```bash
git add src/components/sections/footer.tsx
git commit -m "render JanviWordmark in footer above copyright"
```
