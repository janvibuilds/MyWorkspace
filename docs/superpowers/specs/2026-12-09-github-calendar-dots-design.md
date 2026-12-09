# Design: GitHub contributions calendar — numbered circles (reference image recreation)

**Date:** 2026-12-09 · **Size:** small change (visual layer of one component) · **Reference:** `public/Screenshot 2026-12-09 174001.png`

## Intent

Replace the current square-cell heatmap in `#github` with the reference design: a weekly grid of **circles with the contribution count printed inside each one**, month names above, a minimal `Less — More` dot legend below. Structure copied faithfully from the reference image; **colours adapted** to the portfolio's dark monochrome identity (no pink).

## What stays (unchanged)

- `src/components/sections/github-contributions.tsx` — async server component, jogruber public API, `revalidate: 3600` (hourly ISR), `{date, count}` mapping, error fallback. Fetch/ISR/error logic untouched. **Amended 2026-12-09 (user request):** display window narrowed from *last 365 days* to **Feb 1, 2026 → today** so circles are bigger (~45 columns instead of 53); the total above the calendar becomes the **sum of the displayed window** with the label `N contributions in 2026` (year derived from the window start).
- Section position, `id="github"`, `github.` heading, total-contributions line, `View GitHub` link.
- Tooltip behaviour: minimal, exact UTC date + count + singular/plural, anchored above the hovered cell outside the scroller, clamped to visible width (the review-fixed geometry).
- All other sections, the theme, `globals.css`, no new dependencies.

## What changes — `src/components/ui/git-hub-calendar.tsx` + the data window in `github-contributions.tsx`

### 1. Cells: squares → numbered circles

- Each real day renders as a **circle** (`rounded-full`, `aspect-square`, `w-full`) containing its contribution count as text.
- **Fluid sizing (user's choice #1):** grid stays `repeat(weeks, minmax(0, 1fr))` so circles shrink with the column — ~11–13px on desktop, matching the reference's density. Numbers are small (`text-[7px]`, `sm:text-[8px]`, `leading-none`, tabular-nums) — texture-like but present, exactly like the reference. Nothing scrolls on desktop beyond the existing mobile scroller.
- **Zero days render blank** (circle with fill, no "0") — matching the reference, where empty days are plain circles. My call, stated to the user.
- Padding cells (the leading/trailing alignment blanks) stay invisible, as today.

### 2. Colour ramp (monochrome, dark-identity adapted)

Five levels, same `ceil(count / max × 4)` rule as now, theme-foreground based so light/dark both work:

| Level | Fill | User's wording |
|-------|------|----------------|
| 0 (no contributions) | `bg-foreground/[0.08]` | subtle dark grey |
| 1 low | `bg-foreground/30` | muted charcoal |
| 2 medium | `bg-foreground/55` | medium grey |
| 3 high | `bg-foreground/80` | light grey |
| 4 max | `bg-foreground` (off-white/white) | off-white / white |

No pink/purple/green anywhere.

### 3. Number legibility (contrast rule)

Fill and text must contrast at every level — my call:

- Levels 0–2 (dark→medium fills): text in `text-foreground` (light) at reduced opacity (`/80`) so it reads as texture, not shouting.
- Levels 3–4 (light fills): text in `text-background` (dark) so white circles get near-black numbers.

Numbers use `tabular-nums` so 1-digit and 2-digit counts don't wobble the circle.

### 4. Month labels & weekday labels

- Month names horizontally above the calendar — **kept as-is** (already matches the reference).
- **Weekday side labels (Mon/Wed/Fri) removed** — the reference has none. My call, stated to the user.

### 5. Legend

`Less` — 5 **circular** swatches (same ramp, `rounded-full`) — `More`, below the calendar, `text-muted-foreground`, matching the reference's minimal dot legend.

### 6. Interactions

- Tooltip: unchanged (already minimal and correct).
- Hover: subtle — `hover:ring-1 hover:ring-foreground/40` on the circle plus the existing `transition-colors`; no scale transforms (keeps layout rock-steady at 365 cells). Numbers stay readable during hover (ring doesn't cover the text).

### 7. Accessibility

Unchanged: `role="img"` + `aria-label` on the calendar root; cells `aria-hidden` (visual enhancement; `data-date`/`data-count` remain as the DOM contract for the verify script).

## Approaches considered

| # | Decision | Options | Choice |
|---|----------|---------|--------|
| 1 | Number readability | **(1)** fluid circles, small numbers, no desktop scroll · **(2)** fixed ≥16px circles, horizontal scroll everywhere · **(3)** fluid, hide numbers below a size threshold | **1** — matches the reference density exactly, nothing scrolls; user picked it |
| 2 | Weekday labels | keep Mon/Wed/Fri · drop to match reference | **Drop** — reference has none (my call) |
| 3 | Zero days | print `0` · blank circle | **Blank** — reference shows plain circles (my call) |
| 4 | Implementation | restyle the existing component in place · new component + new section | **Restyle in place** — data layer, section, and DOM contracts are already verified; only the visual layer changes |

## Constraints

- Follow existing conventions (`@/` imports, Tailwind v4, theme tokens).
- No page-level horizontal overflow at 375 / 768 / 1280 (mobile keeps the inner scroller).
- All counts from the API; no hardcoded values; no tokens/secrets.
- Only `git-hub-calendar.tsx` changes; no other section is modified.

## Verification

Update the untracked `.verify-github.mjs` (puppeteer, against the user's dev server):

- Keep: exactly one `#github`, section order, heading, grid shape (7 rows × ≥52 weeks), total matches API, date span, weekday alignment, tooltip exact text / geometry / singular / hide-on-leave, view-GitHub link, no activity feed, no client-side API calls (no-JS render), no error state, responsive overflow ×3, zero console errors.
- Add: **every circle's visible text equals its `data-count`** (real numbers inside circles — the core of this change); zero-count circles are **blank**; cells are circular (`border-radius` ≥ half their width); all fills grayscale + 5-level ramp monotonic; legend has 5 **circular** swatches; weekday side labels absent (Mon/Wed/Fri not in section text — reference fidelity).
- Screenshots: desktop light/dark, tablet, mobile — eyeballed against the reference image (structure) and neighbouring sections (design language).

Gates: `npx tsc --noEmit`, `npm run build`, `node .verify-github.mjs` all green.
