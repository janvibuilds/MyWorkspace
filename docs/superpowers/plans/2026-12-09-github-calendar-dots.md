# GitHub Numbered-Circle Calendar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the square-cell heatmap in `#github` with the reference design — a weekly grid of circles containing each day's real contribution count — in the portfolio's monochrome dark theme.

**Architecture:** Everything above the visual layer stays: `github-contributions.tsx` remains the async server component (jogruber API, `revalidate: 3600`, last 365 days). All change is confined to `src/components/ui/git-hub-calendar.tsx`: cells become `rounded-full` circles that print `day.count` inside, the weekday side column is removed, the legend swatches become circles, and the 5-level ramp values are retuned to the spec's grey→white wording. The untracked `.verify-github.mjs` grows checks that pin the new DOM.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS v4, `puppeteer-core` + local Chrome (all installed; no new dependencies).

**Spec:** `docs/superpowers/specs/2026-12-09-github-calendar-dots-design.md` — the plan argues from the spec; executors read both.

## Global Constraints

- **Only these files change:** `src/components/ui/git-hub-calendar.tsx`, `src/components/sections/github-contributions.tsx` (display window + total label only — Task 4), `.verify-github.mjs` (untracked), and the docs committed in Task 1 / amended in Task 4. `page.tsx`, `layout.tsx`, `globals.css`, and every other section stay byte-identical.
- DOM contracts that must survive (the verify script pins them): `#github` section + `h2` "github."; `[data-date]` / `[data-count]` on day cells; `[role="tooltip"]`; `[data-calendar-scroll]` on the horizontal scroller; `role="img"` + `aria-label` on the calendar root; legend swatch spans keep classes `h-[11px] w-[11px]` (selector depends on `h-[11px]`).
- Ramp values (exact): level 0 `bg-foreground/[0.08]`, 1 `bg-foreground/30`, 2 `bg-foreground/55`, 3 `bg-foreground/80`, 4 `bg-foreground`.
- Text colour rule (refines the doc's rule for contrast; the plan's contrast test proves it): level 1 → `text-foreground`, levels 2–4 → `text-background`, level 0 → no text at all (zero days blank). This holds ≥4.6:1 in both themes.
- Numbers: `text-[7px] sm:text-[8px] leading-none tabular-nums`, printed only when `count > 0`.
- Zero days: circle with level-0 fill, **empty text content** (never render "0").
- Weekday side labels (Mon/Wed/Fri column) removed entirely — reference has none.
- Cells: `rounded-full`, `aspect-square`, fluid width (`w-full` in `repeat(weeks, minmax(0, 1fr))`), no desktop scrolling introduced.
- Tooltip, month labels, padding cells, alignment logic, `aria-label`/`aria-hidden` semantics: unchanged.
- Data: no hardcoded/random values; no tokens/secrets; no new dependencies (`date-fns` not needed).
- Never stage: `src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`, `.verify-filter.mjs`, `.verify-skills.mjs`, `.verify-writing.mjs`, `.verify-footer.mjs`, `.crop-ref.mjs`, any `*.png` screenshots, `public/Minimalist Janvi Portfolio Footer.png`, `public/Modern Technical Stack Portfolio Section.png`, `public/Screenshot 2026-12-08 152146.png`, `public/Screenshot 2026-12-09 174001.png`, `.superpowers/`. Commit explicit paths only, nothing pushed.
- Dev server: the user's own at `http://localhost:3000` serves this directory — verify against it, never start or kill a server.
- Gates: `npx tsc --noEmit`, `npm run build`, `node .verify-github.mjs` (lint is unavailable repo-wide — pre-existing, already reported).

## Review Focus

1. **Numbers wrong or missing inside circles** (the whole point of the redesign) → Task 2 checks: "every circle shows its real count" (`count > 0` ⇒ `textContent === String(count)`) and "zero days are blank circles" (`count === 0` ⇒ `textContent === ""`).
2. **Numbers unreadable against their fill** (7px text on grey) → Task 2 checks: "numbers readable (dark)" and "numbers readable (light)" — WCAG contrast ≥ 3:1 between composited text and fill, asserted in both themes.
3. **Circles squashed or not circular** (text breaking `aspect-square`) → Task 2 check: "cells are circular" (width ≈ height within 1px, border-radius ≥ 50% of the shorter side) plus tablet/mobile screenshots.
4. **Layout regression from removing the weekday column** (alignment, tooltip anchor, overflow shift) → Task 2 keeps the existing checks: "first date lands on its real weekday", "tooltip fully visible + anchored above cell", and the three overflow checks (375/768/1280).
5. **Weekday labels kept or legend broken** (reference fidelity) → Task 2 checks: "no weekday side labels" (Mon/Wed/Fri absent from section text) and "legend" (Less/More + 5 swatches, each `rounded-full`).

---

### Task 1: Commit the docs and update `.verify-github.mjs` (RED)

**Files:**
- Modify: `.verify-github.mjs` (stays untracked)
- Commit: `docs/superpowers/specs/2026-12-09-github-calendar-dots-design.md`, `docs/superpowers/plans/2026-12-09-github-calendar-dots.md`

**Interfaces:**
- Consumes: `http://localhost:3000/` (user's dev server) and the public contributions API (fetched from Node inside the script — unchanged).
- Produces: the 29-check `check(name, pass, detail)` report below; DOM contracts listed in Global Constraints that Task 2 must satisfy.

- [x] **Step 1: Commit the approved design doc and this plan**

```bash
git add docs/superpowers/specs/2026-12-09-github-calendar-dots-design.md docs/superpowers/plans/2026-12-09-github-calendar-dots.md
git commit -m "docs: numbered-circle calendar design and implementation plan"
```

- [x] **Step 2: Update the script**

Edit `.verify-github.mjs` only — keep the skeleton, helpers (`parseColor`, `isGrayscale`, `lightness`), API fetch, and every existing check that isn't listed as changed. Changes, in script order:

| # | Check | Change / assertion |
|---|-------|--------------------|
| 1–11 | existing (section, heading, grid, total, span, weekday alignment, tooltip text/geometry/singular/hide) | **unchanged** |
| 12 | monochrome cells | **unchanged** (fills stay grayscale) |
| 13 | ramp luminance increases | **unchanged** (new ramp values still monotonic: 0.08 < 0.30 < 0.55 < 0.80 < 1.0) |
| 14 | **new:** every circle shows its real count | for all `[data-count]` with `count > 0`: `textContent.trim() === String(count)`; all such cells must have non-empty text |
| 15 | **new:** zero days are blank circles | for all `[data-count="0"]`: `textContent.trim() === ""` (≥1 such cell required) |
| 16 | **new:** cells are circular | for every `[data-date]`: `abs(width − height) ≤ 1` and computed `borderRadius` ≥ 50% of `min(width, height)` |
| 17 | **new:** numbers readable (dark) | WCAG contrast ≥ 3 between composited text colour and composited fill, for every cell with text; compositing: walk up ancestors multiplying `rgba` alpha over their backgrounds until an opaque one (handles `bg-foreground/55`); contrast = `(Llighter + 0.05) / (Ldarker + 0.05)` with standard relative luminance |
| 18 | legend | **extended:** existing Less/More + 5 swatches on `h-[11px]` selector, plus each swatch's computed `borderRadius` ≥ 50% of its width (circle, not square) |
| 19 | month labels | **unchanged** |
| 20 | no weekday side labels | **inverted:** section text must NOT contain `Mon`, `Wed`, or `Fri` (replaces the old "weekday labels present" check) |
| 21–24 | view GitHub link, no activity feed, no client-side API calls, no error state | **unchanged** |
| 25–27 | overflow at 375 / 768 / 1280 | **unchanged** |
| 28 | numbers readable (light) | same assertion as 17, run right after `setTheme(false)` before the light screenshot |
| 29 | zero console errors | **unchanged** (remains the last check) |

- [x] **Step 3: Run it to watch it fail (RED)**

Run: `node .verify-github.mjs; echo "exit: $?"`
Expected: exit 1. Checks 14–17, 18 (rounded-full), 20, and 28 fail against the current square cells with weekday labels; the rest should still pass. If a check crashes on a missing selector instead of reporting FAIL, harden it to report FAIL with a `missing` detail.

---

### Task 2: Restyle the calendar component (GREEN)

**Files:**
- Modify: `src/components/ui/git-hub-calendar.tsx` (visual layer only)

**Interfaces:**
- Consumes: unchanged props; Task 1's checks pin the DOM.
- Produces: same exports as today — `GitHubCalendar({ data, className })` and `ContributionDay { date; count }` — with cells now circular and containing their count text.

- [x] **Step 1: Restyle cells, text, weekday column, legend**

Edit `git-hub-calendar.tsx` (structure and logic — sorting, padding, weeks, month labels, tooltip state/geometry, `aria` — stay exactly as they are):

1. `LEVEL_CLASSES` → the five exact values from Global Constraints.
2. Add a text-class rule beside `levelOf`: `const textClassOf = (level) => (level === 0 ? "" : level === 1 ? "text-foreground" : "text-background")`.
3. Day cells: `rounded-[1.5px]` → `rounded-full`; add `flex items-center justify-center overflow-hidden`; append `{textClassOf(level)}` and, when `count > 0`, render the count: `<span className="text-[7px] sm:text-[8px] leading-none tabular-nums">{day.count}</span>` (empty when `count === 0` — no "0").
4. Padding cells: `rounded-[1.5px]` → `rounded-full` (invisible either way; keeps geometry identical).
5. Remove the entire weekday side-column `<div>` (the `flex flex-col text-[9px] … WEEKDAYS` block) and the now-unused `WEEKDAYS` constant. Keep the `flex gap-2` wrapper — the tooltip lives there.
6. Legend swatches: `rounded-[2px]` → `rounded-full`; keep classes `h-[11px] w-[11px]` and the `Less`/`More` labels.
7. Hover: keep `hover:ring-1 hover:ring-foreground/30` (now on a circle) — no scale transforms.

- [x] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: exit 0 (catches the removed `WEEKDAYS` constant if any reference remains).

- [x] **Step 3: Run verification (GREEN)**

Run: `node .verify-github.mjs; echo "exit: $?"`
Expected: exit 0, 29/29 checks pass. If a check fails, decide product-bug vs test-bug: fix the test only when its expectation is demonstrably wrong (record the justification one line in the ledger), otherwise fix the product.

- [x] **Step 4: Commit**

```bash
git add src/components/ui/git-hub-calendar.tsx
git commit -m "feat: render GitHub calendar as numbered circles per reference design"
```

---

### Task 3: Final gates, screenshots against the reference, footprint

**Files:**
- No new files; re-run gates, compare screenshots, tick this plan.

- [x] **Step 1: Production build**

Run: `npm run build`
Expected: exit 0. Note the `/` route line (should stay `Revalidate 1h`).

- [x] **Step 2: Full verify + visual comparison**

Run: `node .verify-github.mjs` → 29/29.
Then view `github-desktop-dark.png`, `github-desktop-light.png`, `github-tablet.png`, `github-mobile.png` (in `C:/Users/ASUS/AppData/Local/Temp/opencode`) with the `read` tool **next to the reference** `public/Screenshot 2026-12-09 174001.png`: circles with numbers inside, month row on top, dot legend below, no weekday column, monochrome grey→white in both themes, no squashing/overflow, numbers legible. Fix any visual deviation (product change → re-run Task 2 Steps 2–3 and re-commit).

- [x] **Step 3: Footprint check**

Run: `git status --porcelain`
Expected beyond the user's pre-existing files (Global Constraints "Never stage" list): only `.verify-github.mjs` (untracked, by convention) and `docs/superpowers/plans/2026-12-09-github-calendar-dots.md` (about to be ticked). Nothing else.

- [x] **Step 4: Tick plan checkboxes and commit**

Check every `- [x]` in this file, then:

```bash
git add docs/superpowers/plans/2026-12-09-github-calendar-dots.md
git commit -m "docs: tick numbered-circle calendar plan checkboxes"
```

---

### Task 4: Narrow the window — Feb 1, 2026 → today (user amendment)

**Why:** 53 columns (Dec→Dec) makes circles ~11px. Feb 1, 2026 → today = 312 days ≈ 45 columns ≈ 14px circles. Feb 1, 2026 is a Sunday, so the grid starts clean (no leading padding). **User decisions:** fixed start `2026-02-01`; total = sum of the displayed window; label `N contributions in 2026` (year derived from the window start).

**Files:**
- Modify: `.verify-github.mjs` (untracked), `src/components/sections/github-contributions.tsx`, `docs/superpowers/{specs,plans}/2026-12-09-github-calendar-dots*.md` (amendments already written)

**Interfaces:**
- Consumes: unchanged API (`?y=last`, `revalidate: 3600`).
- Produces: section renders `date >= "2026-02-01"` days only; `total` = their sum; label regex `([\d,]+) contributions in 2026`.

- [x] **Step 1: Update the verify script (RED)**

| Check | Change |
|---|---|
| header `days` (line ~11) | `api.contributions.filter((d) => d.date >= "2026-02-01")` — same window the section renders; `total`, `maxCount`, span, tooltip `oldDay` all derive from it |
| 4 calendar grid | `cells >= 40 * 7 && cells <= 50 * 7` (45–48 columns Feb→Dec; replaces `>= 52 * 7`) |
| 5 total regex | `in the last year` → `in 2026` |
| 23 no-JS regex | same wording change |

Expected RED: `calendar grid`, `total matches API`, `date span`, `no client-side API calls` fail (product still renders 365 days + old wording); rest pass — including `zero days` (≥1 zero inside Feb→Dec) and `month labels` (Feb..Dec = 11 ≥ 10).

- [x] **Step 2: Change the data window (GREEN)**

`github-contributions.tsx` only:
1. Add `const START_DATE = "2026-02-01"; // display window: last Feb → today` beside `CONTRIBUTIONS_API`.
2. `data.contributions.slice(-365)` → `data.contributions.filter(({ date }) => date >= START_DATE)`.
3. Label: `contributions in the last year` → `contributions in {START_DATE.slice(0, 4)}` (renders `contributions in 2026`).

- [x] **Step 3: Gates**

`npx tsc --noEmit` → 0; `node .verify-github.mjs` → 29/29; `npm run build` → 0 with `/` still `Revalidate 1h`.

- [x] **Step 4: Commit**

```bash
git add src/components/sections/github-contributions.tsx
git commit -m "feat: show GitHub calendar from last Feb with matching total"
```
