# Footer Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Completely replace the site footer with the reference composition — large static JANVI mark with side hairlines, CTA row, three link columns, bottom bar — as a dark, always-consistent extension of the existing portfolio.

**Architecture:** Single client component rewrite of `src/components/sections/footer.tsx` (needs `"use client"` for the `motion/react` reveal and `useLenis` back-to-top), plus one new static asset extracted from the reference PNG (white glyphs → luminance alpha, no grid). Verification is a puppeteer script against the user's running dev server, following the `.verify-skills.mjs` skeleton.

**Tech Stack:** Next.js 16 (App Router), Tailwind CSS v4, `motion/react`, `lenis/react`, `puppeteer-core` + local Chrome (all already installed).

**Spec:** `docs/superpowers/specs/2026-12-08-footer-redesign-design.md` — the plan argues from the spec; executors read both.

## Global Constraints

- Exact copy: CTA `Have something worth building?` / `I&apos;m always open to interesting projects, collaborations, and conversations.` / `Let&apos;s talk ↗`; Brand column `JANVI`, `Full Stack / Blockchain Engineer` (= `ABOUT_ME.title`), `Building products at the intersection of software, blockchain, and design.`; bottom bar `© {year} {ABOUT_ME.name}. All rights reserved.`, `Open to interesting conversations.`, `Back to top ↑`; column labels `Explore`, `Connect`.
- Explore links exactly: About→`#about`, Experience→`#experience`, Projects→`#projects`, Technical Stack→`#skills`, Gallery→`/gallery`, Contact→`#contact`.
- Connect links exactly from `SOCIAL_LINKS`: GitHub `https://github.com/janvibuilds`, LinkedIn `https://linkedin.com/in/janvibuilds`, Email `https://mail.google.com/mail/?view=cm&fs=1&to=janvisinghal10@gmail.com…` (Gmail compose, `target="_blank" rel="noopener noreferrer"` for all three), Resume `/resume` (same tab).
- Footer is dark in **both** themes: `bg-black`, text `text-white/90` (primary) · `/80` (links) · `/60` (back-to-top) · `/50` (secondary) · `/40` (muted/labels), hairlines `border-white/10`/`bg-white/10`. No `globals.css` edits; no colors beyond Tailwind `black`/`white` + opacity.
- Mark: `public/janvi-mark-footer.png` only; `w-[44%] max-w-[330px] h-auto` + intrinsic `width`/`height` attrs (aspect locked, never distorted); no liquid cursor; reveal skipped under `useReducedMotion()`.
- No new dependencies. No changes to `page.tsx`, other sections, navbar, or theme.
- Never stage: `src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`, `.verify-filter.mjs`, any `*.png` screenshots, `public/Minimalist Janvi Portfolio Footer.png`, `public/Modern Technical Stack Portfolio Section.png`, `.superpowers/`.
- Gates: `npx tsc --noEmit`, `npm run build`, `node .verify-footer.mjs` (lint unavailable repo-wide — pre-existing, already reported).
- Dev server: the user's own at `http://localhost:3000` — verify against it; never start/kill a server (Next 16 allows one per directory).
- Commits: explicit paths only, nothing pushed. Untracked by convention: `.crop-ref.mjs`, `.verify-footer.mjs`.

## Review Focus

1. **Mark stretched/squashed or wrongly sized** (spec's hardest rule) → test in Task 3 Step 2: check "mark aspect undistorted" (rendered w/h within 1% of PNG natural aspect) and "mark width 44% ±3 of column".
2. **Mark stuck invisible** — reveal never fires, or reduced-motion user sees nothing → tests "reveal armed" (opacity 0 before scroll), "reveal completes" (opacity 1 after scroll), "reduced motion: mark visible without animation" (emulated `prefers-reduced-motion`, opacity 1 with no scroll).
3. **Broken, invented, or unsafe links** → tests: exact-href assertions for CTA/Explore/Connect, every `#…` target exists in DOM, `/gallery` + `/resume` return 200, external anchors carry `target="_blank"` + `rel` containing `noopener`.
4. **Light-theme contrast failure** — off-white text or `.btn` unreadable on the black footer → tests "light theme: footer dark + heading off-white" and "light theme: .btn dark text on light pill" (computed colors), plus light/dark screenshots in Task 4.
5. **Mobile horizontal overflow or awkward stacking** → tests at 375px: `scrollWidth ≤ innerWidth`, CTA stacked, columns stacked with `border-top` and no `border-left`, bottom bar stacked; repeated at 768px for overflow.
6. **Old footer left behind** (second `<footer>` or stale wordmark) → test "exactly one footer" + all four screenshots eyeballed in Task 4.

---

### Task 1: Extract and commit the JANVI mark asset (and docs)

**Files:**
- Modify: `.crop-ref.mjs` (untracked)
- Create: `public/janvi-mark-footer.png`
- Commit: `docs/superpowers/specs/2026-12-08-footer-redesign-design.md`, `docs/superpowers/plans/2026-12-08-footer-redesign.md`

**Interfaces:**
- Produces: `public/janvi-mark-footer.png` — white RGBA PNG of the mark (crop dims printed by the script). Consumed by Task 3's `<img>` and Task 2's selector `img[src*="janvi-mark-footer"]`.

- [ ] **Step 1: Commit the approved design doc and this plan**

```bash
git add docs/superpowers/specs/2026-12-08-footer-redesign-design.md docs/superpowers/plans/2026-12-08-footer-redesign.md
git commit -m "docs: footer redesign design and implementation plan"
```

- [ ] **Step 2: Point `.crop-ref.mjs` output at `public/`**

Replace the `DURABLE` constant with `C:/Users/ASUS/janvi/MyWorkspace/public/janvi-mark-footer.png`, and delete the `SCREEN` constant, the `mkdirSync` line, and the `writeFileSync(\`${SCREEN}/assets/janvi-mark.png\`, buf)` line. Keep the bbox detection and white→alpha conversion exactly as they are (they already produce a luminance-ramped alpha).

- [ ] **Step 3: Run the extraction**

Run: `node .crop-ref.mjs`
Expected: prints JSON `{ image, markBBox, crop: [w, h], bytes }` and `public/janvi-mark-footer.png` exists. Record `crop` dims — they are Task 3's `width`/`height` attribute values.

- [ ] **Step 4: Verify the asset**

Run: `node -e "const b=require('fs').readFileSync('public/janvi-mark-footer.png'); console.log('bytes',b.length,'dims',b.readUInt32BE(16)+'x'+b.readUInt32BE(20))"`
Expected: `bytes` > 10000, dims equal the `crop` dims from Step 3. Then view the PNG with the `read` tool: glyph intact, no grid background, no side lines.

- [ ] **Step 5: Commit the asset**

```bash
git add public/janvi-mark-footer.png
git commit -m "assets: extract clean JANVI mark from footer reference"
```

---

### Task 2: Write the failing verification script `.verify-footer.mjs`

**Files:**
- Create: `.verify-footer.mjs` (stays untracked)

**Interfaces:**
- Consumes: `http://localhost:3000/` (user's dev server), `public/janvi-mark-footer.png` (Task 1).
- Produces: `check(name, pass, detail)` accumulator → printed `PASS`/`FAIL` lines + exit code 0/1. Screenshots to `C:/Users/ASUS/AppData/Local/Temp/opencode`.

- [ ] **Step 1: Write the script**

Skeleton identical to `.verify-skills.mjs`: `puppeteer-core`, `executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe"`, viewport 1280×800, `setTheme(dark)` helper toggling `document.documentElement.classList` `dark` + `colorScheme`, console/pageerror collection (ignore favicon 404s), `check()` list, final summary + `process.exit`. Look up elements **by text** inside the single `footer` (labels are unique) unless noted. Assert exactly these checks, in this order:

| # | Name | Assertion |
|---|------|-----------|
| 1 | exactly one footer | `document.querySelectorAll('footer').length === 1` |
| 2 | mark image loaded | `img[src*="janvi-mark-footer"]` exists, `naturalWidth > 0` |
| 3 | mark aspect undistorted | `\|renderedW/renderedH − naturalW/naturalH\| / (naturalW/naturalH) < 0.01` |
| 4 | mark width 44% ±3 of column | `renderedW / (footerRect.width − 32)` between 0.41 and 0.47 |
| 5 | two hairlines flank the mark | mark's parent has exactly 2 child `span`s with `offsetHeight ≤ 2`, first and last child |
| 6 | reveal armed | before scrolling: computed `opacity` of mark's parent `=== "0"` |
| 7 | reveal completes | after `scrollIntoView()` + 1200ms: `opacity === "1"` |
| 8 | reduced motion: mark visible without animation | new page, `emulateMediaFeatures prefers-reduced-motion: reduce`, reload, **no scroll**: opacity `=== "1"` |
| 9 | CTA heading exact | footer `h2` text `=== "Have something worth building?"` |
| 10 | CTA text exact | footer `p` text `=== "I'm always open to interesting projects, collaborations, and conversations."` |
| 11 | CTA button | `a.btn` with text containing `Let's talk`, `href === "#contact"`, `#contact` exists in DOM |
| 12 | CTA same row (desktop) | `btnRect.x > h2Rect.x + 250` at 1280px |
| 13 | explore links exact | exactly the 6 `[label, href]` pairs from Global Constraints, each `#…` target exists in DOM |
| 14 | connect links exact | 4 links in order GitHub/LinkedIn/Email/Resume with hrefs from Global Constraints (Email matched by prefix `https://mail.google.com/mail/?view=cm&fs=1&to=janvisinghal10@gmail.com`) |
| 15 | external links safe | GitHub/LinkedIn/Email anchors have `target="_blank"` and `rel` containing `noopener` |
| 16 | routes alive | in Node: `fetch("http://localhost:3000/gallery")` and `/resume` → status 200 |
| 17 | bottom bar texts | contains exact strings `© 2026 Janvi. All rights reserved.`, `Open to interesting conversations.`, and a `<button>` containing `Back to top` |
| 18 | back to top scrolls | at page bottom (`scrollY > 500`), click button, wait 2200ms, `scrollY < 50` |
| 19 | desktop: 3 columns + dividers | at 1280px: the 3 children of `footer div.grid` share a row (`|Δy| < 30`), col2 and col3 computed `border-left-width === "1px"` |
| 20 | tablet: 3 columns + no overflow | at 768px: same 3-across assertion + `documentElement.scrollWidth ≤ innerWidth` |
| 21 | mobile: stacked + no overflow | at 375px: `scrollWidth ≤ innerWidth`; CTA button below the CTA paragraph; col2 `top > col1.bottom`; col2 `border-left-width === "0px"` and `border-top-width === "1px"`; bottom bar is a column (`flex-direction: column`) |
| 22 | light theme: footer dark + heading off-white | `setTheme(false)`: footer computed bg luminance < 30; `h2` color r,g,b all ≥ 250 with alpha ≥ 0.8 |
| 23 | light theme: .btn legible | `setTheme(false)`: `a.btn` computed `color` luminance < 100 and `background-image` contains `linear-gradient` |
| 24 | dark theme: heading visible | `setTheme(true)`: `h2` color white ≥ 250, footer bg luminance < 30 |
| 25 | zero console errors | no `pageerror`, no `console` type `error` (favicon filtered) |

Screenshots (after layout/theme checks): `footer-desktop-light.png`, `footer-desktop-dark.png` (1280px), `footer-tablet.png` (768px), `footer-mobile.png` (375px) into `C:/Users/ASUS/AppData/Local/Temp/opencode`.

- [ ] **Step 2: Run the script to verify it fails (red)**

Run: `node .verify-footer.mjs`
Expected: exit 1 with FAILs for checks 2–15, 17–24 (old footer has no mark/CTA/columns/bottom bar). Checks 1, 16, 21-overflow, 25 may pass on old code — that is fine. If a check *errors* instead of failing (e.g. selector matches nothing → TypeError), harden the check so it reports FAIL, not a crash.

---

### Task 3: Rewrite `src/components/sections/footer.tsx`

**Files:**
- Modify: `src/components/sections/footer.tsx` (complete replacement; default export name `Footer` unchanged — `page.tsx:36` imports it)

**Interfaces:**
- Consumes: `public/janvi-mark-footer.png` + Step-3 crop dims (Task 1), `ABOUT_ME`/`SOCIAL_LINKS` from `@/app/constants/data`, `motion/react`, `lenis/react`.
- Produces: `<footer>` landmark rendered by `page.tsx` inside the existing `max-w-3xl` dashed column (no `page.tsx` change).

- [ ] **Step 1: Replace `footer.tsx` with the new client component**

```tsx
"use client";

import { motion, useReducedMotion } from "motion/react";
import { useLenis } from "lenis/react";
import { ABOUT_ME, SOCIAL_LINKS } from "@/app/constants/data";

const EXPLORE_LINKS: [string, string][] = [
  ["About", "#about"], ["Experience", "#experience"], ["Projects", "#projects"],
  ["Technical Stack", "#skills"], ["Gallery", "/gallery"], ["Contact", "#contact"],
];

export default function Footer() {
  const reduce = useReducedMotion();
  const lenis = useLenis();
  const scrollToTop = () => {
    if (lenis) lenis.scrollTo(0, { duration: 1.5 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <footer className="border-t border-white/10 bg-black text-white/90">
      {/* 1 — mark row: hairline · motion reveal · hairline */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 8 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="flex items-center gap-4 px-4 pt-10 pb-8 sm:gap-6"
      >
        <span aria-hidden className="h-px flex-1 bg-white/10" />
        <img src="/janvi-mark-footer.png" alt="Janvi" width={cropW} height={cropH}
             className="h-auto w-[44%] max-w-[330px]" />
        <span aria-hidden className="h-px flex-1 bg-white/10" />
      </motion.div>
      {/* 2 — CTA row: text block left, existing .btn right; stacks <640px */}
      <div className="flex flex-col gap-4 px-4 pb-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Have something worth building?</h2>
          <p className="mt-1.5 text-sm text-white/50">I&apos;m always open to interesting projects, collaborations, and conversations.</p>
        </div>
        <a href="#contact" className="btn shrink-0 self-start sm:self-auto">Let&apos;s talk ↗</a>
      </div>
      {/* 3 — three columns; hairline dividers ≥640px, stacked with border-t below */}
      <div className="grid grid-cols-1 gap-6 px-4 pb-10 sm:grid-cols-3 sm:gap-0">
        <div className="sm:pr-6">
          <p className="text-lg font-semibold tracking-wide">JANVI</p>
          <p className="mt-1 text-sm text-white/50">{ABOUT_ME.title}</p>
          <p className="mt-3 text-sm text-white/40">Building products at the intersection of software, blockchain, and design.</p>
        </div>
        <div className="border-t border-white/10 pt-6 sm:border-t-0 sm:border-l sm:border-white/10 sm:px-6 sm:pt-0">
          <h3 className="text-[11px] uppercase tracking-[0.18em] text-white/40">Explore</h3>
          <ul className="mt-3 space-y-2">
            {EXPLORE_LINKS.map(([label, href]) => (
              <li key={href}>
                <a href={href} className="text-sm text-white/80 transition-colors hover:text-white">{label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="border-t border-white/10 pt-6 sm:border-t-0 sm:border-l sm:border-white/10 sm:pl-6 sm:pt-0">
          <h3 className="text-[11px] uppercase tracking-[0.18em] text-white/40">Connect</h3>
          <ul className="mt-3 space-y-2">
            <li><a href={SOCIAL_LINKS.github} target="_blank" rel="noopener noreferrer" className="text-sm text-white/80 transition-colors hover:text-white">GitHub</a></li>
            <li><a href={SOCIAL_LINKS.linkedin} target="_blank" rel="noopener noreferrer" className="text-sm text-white/80 transition-colors hover:text-white">LinkedIn</a></li>
            <li><a href={SOCIAL_LINKS.email} target="_blank" rel="noopener noreferrer" className="text-sm text-white/80 transition-colors hover:text-white">Email</a></li>
            <li><a href={SOCIAL_LINKS.resume} className="text-sm text-white/80 transition-colors hover:text-white">Resume</a></li>
          </ul>
        </div>
      </div>
      {/* 4 — bottom bar: 3-part row ≥640px, stacked centred below */}
      <div className="flex flex-col items-center gap-2 border-t border-white/10 px-4 py-5 text-center text-xs text-white/40 sm:flex-row sm:justify-between sm:text-left">
        <span>© {new Date().getFullYear()} {ABOUT_ME.name}. All rights reserved.</span>
        <span>Open to interesting conversations.</span>
        <button type="button" onClick={scrollToTop}
                className="cursor-pointer text-white/60 transition-colors hover:text-white">Back to top ↑</button>
      </div>
    </footer>
  );
}
```

Notes: `cropW`/`cropH` = the `crop` dims recorded in Task 1 Step 3. `h2` inherits `text-white/90` from the footer root; `JANVI` inherits it too. The old footer's `JanviWordmark` import, `Link`, `ArrowUpRight`, and ASCII-art comment block are removed with the rewrite (component file itself untouched).

- [ ] **Step 2: Run verification (green)**

Run: `node .verify-footer.mjs`
Expected: exit 0, all 25 checks PASS. Ruling carried from previous phase: if a check fails, decide product-bug vs test-bug — fix the *test* only when its expectation is demonstrably wrong (record the justification); otherwise fix the product. Screenshots land in the temp dir.

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 4: Commit the footer**

```bash
git add src/components/sections/footer.tsx
git commit -m "feat: redesign footer with JANVI mark, CTA, link columns, bottom bar"
```

---

### Task 4: Final gates, screenshots, footprint

**Files:**
- No new files; re-run gates; tick this plan.

- [ ] **Step 1: Production build**

Run: `npm run build`
Expected: exit 0.

- [ ] **Step 2: Full verify + visual comparison**

Run: `node .verify-footer.mjs` → exit 0. Then view the four screenshots with the `read` tool, side-by-side with `public/Minimalist Janvi Portfolio Footer.png` and the neighbouring sections above the footer: mark shape/proportions and hairlines match the reference; CTA/columns/bottom bar spacing reads as a natural extension of the site; light and dark both legible; nothing wraps awkwardly at 768px; no overflow at 375px. Fix any visual deviation (product change → re-run Step 1–2 of Task 3; commit if the product changed).

- [ ] **Step 3: Footprint check**

Run: `git status --porcelain`
Expected beyond the user's pre-existing files (`src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`, `.verify-filter.mjs`, `skills-*.png`/screenshots, `public/Minimalist Janvi Portfolio Footer.png`, `public/Modern Technical Stack Portfolio Section.png`): only `docs/superpowers/plans/2026-12-08-footer-redesign.md` (ticked) and nothing else unstaged that belongs to this work. All other changes in the diff must be from Tasks 1/3 commits.

- [ ] **Step 4: Tick plan checkboxes and commit**

Check every `- [x]` in this file, then:

```bash
git add docs/superpowers/plans/2026-12-08-footer-redesign.md
git commit -m "docs: tick footer redesign plan checkboxes"
```
