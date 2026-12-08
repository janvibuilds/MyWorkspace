# Design: GitHub contributions section redesign (21st.dev GitHub Calendar, real data)

**Date:** 2026-12-08 · **Size:** small–medium change · **Approaches:** server-fetched + cached data (A, chosen by user) · faithful rebuild of the 21st.dev component (its source is gated by an API key)

## Intent

Replace the existing GitHub contributions section's visual implementation with the shared 21st.dev **GitHub Calendar** component (`https://21st.dev/@designali-in/components/git-hub-calendar`), fed with real contribution data from `https://github.com/janvibuilds`. The section keeps its position (`#github`, between Technical Stack and Holopin), its navigation anchor, and its `github.` heading. Nothing else on the site changes.

## Goals

- **New UI component** `src/components/ui/git-hub-calendar.tsx` (client) with the 21st.dev component's public API: `GitHubCalendar({ data })` where `data: { date: string; count: number }[]` (named export, as in the demo usage `<GitHubCalendar data={contributionData} />`).
- **Calendar visualisation** (faithful to the demo, monochrome per the user's spec):
  - 7-row grid (`grid grid-flow-col grid-rows-7 gap-[2px]`), one column per week, compact `aspect-square` cells with small radius.
  - Weeks aligned to real calendar weeks (Sunday-first); the first/last weeks padded so dates land on their real weekday.
  - Month labels across the top, aligned to their week columns; weekday labels down the left (Mon/Wed/Fri at small screens-safe size, all seven if they fit).
  - `Less` / `More` legend with the five swatches.
  - Monochrome levels via theme foreground opacity: `0 → bg-foreground/[0.08]`, `1 → /25`, `2 → /45`, `3 → /70`, `4 → bg-foreground`. In the dark theme this is exactly the requested ramp (subtle dark grey → muted grey → lighter grey → off-white → white); in the light theme it flips to the same monochrome language. Levels computed from `count / max` (same `ceil(ratio × 4)` rule as the 21st source).
  - Hover tooltip anchored above the hovered cell (clamped to the calendar's width): exact date via `Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })`, count, and singular/plural wording (`1 contribution` / `4 contributions`). No animation library; lightweight state only.
  - Accessibility: the calendar wrapper gets `role="img"` + an `aria-label` summarising the period and total; individual cells are decorative (`aria-hidden`) because hover tooltips are a visual enhancement.
- **Data layer** (approach A, chosen by user): `src/components/sections/github-contributions.tsx` becomes an **async server component** that fetches `https://github-contributions-api.jogruber.de/v4/janvibuilds?y=last` with `next: { revalidate: 3600 }` (hourly ISR refresh), keeps the latest **365 days**, maps to `{ date, count }`, and passes them to `<GitHubCalendar data={…} />`. No token, no secret, no client-side request per visitor.
- **Section layout**: keep `id="github"` and the `github.` heading row exactly as they are. Above the calendar keep the existing "N contributions in the last year" line (total computed from the displayed 365 days) and the `View GitHub` link to `https://github.com/janvibuilds` (new tab, `noopener noreferrer`). Calendar inside `p-4` matching the old spacing.
- **Error handling**: if the fetch fails, render the existing-style fallback ("GitHub activity unavailable" + a `View GitHub` button); never crash the page. No loading state is needed because the data is server-rendered.

## Non-goals

- No second contribution section; the old heatmap **and** the old activity/events feed are removed with the rewrite (the old `api.github.com` events request disappears too).
- No changes to `page.tsx`, navbar, other sections, `globals.css`, or the theme.
- No new dependencies (`date-fns` is not needed: `Intl.DateTimeFormat` covers the tooltip and month labels). No PAT/GraphQL integration for now (public contributions only, as the user's "this is my id" answer implies; can be added later).
- The dead `github-contributions-api.jogruber.de` preconnect in `layout.tsx` is left untouched (pre-existing, harmless).

## Approaches considered (decided with user)

| # | Decision | Options | Choice |
|---|----------|---------|--------|
| 1 | Data fetching | **A** server fetch + hourly cache · **B** client fetch on mount (current pattern) | **A** — no per-visitor request, automatic refresh, no secrets |
| 2 | Component source | install exact 21st component (needs `API_KEY_21ST`) · faithful rebuild from the public demo | **Rebuild** — source is gated; the demo's API, grid, tooltip and legend are reproduced, styled with the site's design language |

## Decisions (as agreed)

- Data is the public contribution API for `janvibuilds` (365 days, real dates/counts), server-fetched with `revalidate: 3600`. The page becomes ISR with a 1-hour window.
- Heatmap colours are theme-foreground opacity steps (monochrome in both themes); no GitHub green anywhere.
- Section copy: heading `github.` (unchanged), `N contributions in the last year`, `View GitHub ↗` link.
- Files: 1 new UI component + 1 rewritten section; verification script untracked (repo convention).

## Constraints

- Follow existing conventions (`@/` imports, Tailwind v4 utilities, theme tokens `border-border`, `text-muted-foreground`, `foreground`).
- Responsive: the grid scrolls horizontally inside its own container on narrow screens (cells keep a readable minimum size), with zero page-level horizontal overflow at 375px.
- No hardcoded/random contribution values; all counts come from the API response.

## Verification

- New untracked `.verify-github.mjs` (puppeteer-core against the dev server, `.verify-skills.mjs` skeleton):
  - exactly one `#github` section, same position in the page order;
  - 7 rows × ~53 columns of cells (cell count divisible by 7, ≥ 52 columns);
  - the displayed total equals the sum of the API's last 365 days (real data, > 0);
  - hovering a cell shows the tooltip with the exact UTC date, the count, and `contribution`/`contributions` wording;
  - all cell background colours are grayscale (r ≈ g ≈ b) and follow the 5-step ramp;
  - month labels ≥ 10 and weekday labels present;
  - legend has 5 swatches;
  - no horizontal page overflow at 375 / 768 / 1280; the calendar container scrolls instead;
  - zero console errors; screenshots (desktop light/dark, tablet, mobile) for eyeballing against the old section and neighbouring sections.
- `npx tsc --noEmit` and `npm run build` pass.
- `git status` shows only the new component + rewritten section (+ untracked verify script) beyond pre-existing user files.
