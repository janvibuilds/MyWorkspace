# GitHub Calendar Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the GitHub contributions section's visual implementation with a faithful, monochrome rebuild of the shared 21st.dev GitHub Calendar component, fed by real contribution data for `janvibuilds`, fetched server-side with an hourly cache.

**Architecture:** One new client UI component (`src/components/ui/git-hub-calendar.tsx`) rendering the 7×~53 heatmap with month/weekday labels, legend and hover tooltip from a `data: {date, count}[]` prop. The existing section becomes an async server component that fetches the public contributions API with `next: { revalidate: 3600 }` (ISR), normalises the last 365 days and passes them to the calendar. No new dependencies.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS v4, `lucide-react`, `puppeteer-core` + local Chrome for verification (all already installed).

**Spec:** `docs/superpowers/specs/2026-12-08-github-calendar-redesign-design.md` — the plan argues from the spec; executors read both.

## Global Constraints

- Keep `id="github"` on the section, its position in `page.tsx`'s sections array (between `Skills` and `HolopinBoard`), and the `github.` heading row exactly as today.
- Data: `https://github-contributions-api.jogruber.de/v4/janvibuilds?y=last`, server-side only, `next: { revalidate: 3600 }`, last 365 entries, mapped to `{ date, count }`. No token, no secret, no hardcoded or random values.
- Monochrome only: level classes `bg-foreground/[0.08]`, `bg-foreground/25`, `bg-foreground/45`, `bg-foreground/70`, `bg-foreground` (0→4). No `emerald`/green anywhere in the section.
- Tooltip: exact date `Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })` + `No`/count + `contribution`/`contributions`.
- New deps: **none** (`date-fns` not needed).
- Never stage: `src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`, `.verify-filter.mjs`, `.verify-skills.mjs`, `.verify-writing.mjs`, `.verify-footer.mjs`, `.crop-ref.mjs`, any `*.png` screenshots, `public/Minimalist Janvi Portfolio Footer.png`, `public/Modern Technical Stack Portfolio Section.png`, `public/Screenshot 2026-12-08 152146.png`, `.superpowers/`. Commit explicit paths only, nothing pushed.
- Dev server: the user's own at `http://localhost:3000` serves this directory — verify against it, never start or kill a server.
- Gates: `npx tsc --noEmit`, `npm run build`, `node .verify-github.mjs` (lint is unavailable repo-wide — pre-existing, already reported).

## Review Focus

1. **Heatmap misaligned** (dates on the wrong weekday or month labels offset) → test "first date lands on its real weekday" + "month labels ≥ 10".
2. **Fake or stale data** (hardcoded counts, total not matching GitHub) → tests "total matches API (± tolerance)" and "tooltip count matches API exactly for an old date".
3. **Tooltip broken** (missing, wrong date format, wrong plural) → tests "tooltip exact text", "singular wording", "tooltip hides on leave".
4. **Non-monochrome / invisible cells** (green leaked in, ramp flat or unreadable in light theme) → tests "all cell colours grayscale", "ramp luminance increases", light-theme screenshot in Task 3.
5. **Page overflow on mobile** (calendar pushes the page wider) → test "no page overflow at 375, scroller can scroll" + 768/1280 overflow checks.

---

### Task 1: Commit the docs and write the failing verification script `.verify-github.mjs`

**Files:**
- Create: `.verify-github.mjs` (stays untracked)
- Commit: `docs/superpowers/specs/2026-12-08-github-calendar-redesign-design.md`, `docs/superpowers/plans/2026-12-08-github-calendar-redesign.md`

**Interfaces:**
- Consumes: `http://localhost:3000/` (user's dev server) and the public contributions API (fetched from Node inside the script).
- Produces: `check(name, pass, detail)` accumulator → `PASS`/`FAIL` lines + exit code 0/1; screenshots `github-desktop-light.png`, `github-desktop-dark.png`, `github-tablet.png`, `github-mobile.png` in `C:/Users/ASUS/AppData/Local/Temp/opencode`.

- [ ] **Step 1: Commit the approved design doc and this plan**

```bash
git add docs/superpowers/specs/2026-12-08-github-calendar-redesign-design.md docs/superpowers/plans/2026-12-08-github-calendar-redesign.md
git commit -m "docs: GitHub calendar redesign design and implementation plan"
```

- [ ] **Step 2: Write the script**

Skeleton identical to `.verify-skills.mjs`: `puppeteer-core`, `executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe"`, viewport 1280×800, `emulateMediaFeatures` prefers-reduced-motion no-preference, `setTheme(dark)` helper toggling `document.documentElement.classList` `dark` + `colorScheme`, console/pageerror collection (ignore favicon 404s), request-URL collection via `p.on("request", …)`, `check(name, pass, detail)`, final summary + `process.exit`. Fetch the API once in Node:

```js
const api = await fetch("https://github-contributions-api.jogruber.de/v4/janvibuilds?y=last").then(r => r.json());
const days = api.contributions.slice(-365);                 // same slice the section renders
const total = days.reduce((s, d) => s + d.count, 0);
const maxCount = Math.max(...days.map(d => d.count));
const byDate = Object.fromEntries(days.map(d => [d.date, d.count]));
```

Assert exactly these checks, in this order:

| # | Name | Assertion |
|---|------|-----------|
| 1 | exactly one #github section | `document.querySelectorAll("#github").length === 1` |
| 2 | section order preserved | `#github` follows `#skills` in document order (`compareDocumentPosition`) |
| 3 | heading unchanged | `#github h2` text `=== "github."` |
| 4 | calendar grid | `#github [data-date]` count `% 7 === 0` and `>= 52 * 7` |
| 5 | total matches API | displayed `"N contributions in the last year"` N is `> 0` and `|N − total| <= max(10, total * 0.01)` (1-hour cache tolerance) |
| 6 | date span | first cell `data-date` `=== days[0].date`; last cell date within 1 day of `days[days.length-1].date` |
| 7 | first date lands on its real weekday | index of `[data-date="${days[0].date}"]` among `[data-date]` cells `=== new Date(days[0].date + "T00:00:00Z").getUTCDay()` |
| 8 | tooltip exact text | `page.hover('[data-date="${oldDate}"]')` (a date ≥ 30 days before the last, count `n = byDate[oldDate]`); after 300ms `[role="tooltip"]` text `=== \`${n} contributions on ${expected}\`` where `expected` = `Intl.DateTimeFormat("en", {month:"short", day:"numeric", year:"numeric", timeZone:"UTC"}).format(new Date(oldDate+"T00:00:00Z"))` (assert `n !== 1` for this date, pick another date otherwise) |
| 9 | singular wording | if any date in `days` has count `1`: hover it and assert text starts `"1 contribution on"`; otherwise record as skipped with detail `no count-1 date` and count it as PASS only if the plural form was verified in check 8 |
| 10 | tooltip hides on leave | `page.mouse.move(0, 0)` + 200ms → no `[role="tooltip"]` in `#github` |
| 11 | monochrome cells | every `[data-date]` computed `backgroundColor` has channel spread `<= 3` and no green dominance (`g − max(r, b) <= 2`) |
| 12 | ramp luminance increases | group cells by level `count === 0 ? 0 : max(1, ceil(count / maxCount * 4))`; mean luminance strictly increases from level 0 to 4 (all five levels must exist in the data) |
| 13 | legend | `#github` text contains `Less` and `More`; 5 swatch spans with the level backgrounds |
| 14 | month labels | at least 10 spans whose text matches `/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/` |
| 15 | weekday labels | `#github` text contains `Mon`, `Wed`, `Fri` |
| 16 | view GitHub link | `#github a` to `https://github.com/janvibuilds` has `target="_blank"` and `rel` containing `noopener` |
| 17 | no activity feed | `#github` text does not contain `activity` and there is no `h3` inside `#github` |
| 18 | no client-side API calls | no collected request URL contains `jogruber.de/v4` or `api.github.com` |
| 19 | no error state | `#github` text does not contain `GitHub activity unavailable` |
| 20 | mobile: no page overflow, scroller scrolls | at 375px: `document.documentElement.scrollWidth <= innerWidth` and `[data-calendar-scroll]`.scrollWidth > clientWidth |
| 21 | tablet: no overflow | at 768px: `documentElement.scrollWidth <= innerWidth` |
| 22 | desktop: no overflow | back at 1280px: `documentElement.scrollWidth <= innerWidth` |
| 23 | zero console errors | no `pageerror`, no console type `error` (favicon filtered) |

Screenshots after the layout/theme checks: full `#github` element at 1280 light, 1280 dark, 768, 375.

- [ ] **Step 3: Run it to watch it fail (RED)**

Run: `node .verify-github.mjs; echo "exit: $?"`
Expected: exit 1. Checks that already hold on the old section may pass (1–3, possibly 5 and the overflow checks); check 18 fails on old code (it fetches the API client-side); everything specific to the new calendar (4, 6–17, 19) fails. If a check crashes instead of failing (TypeError from a missing selector), harden it to report FAIL with a `missing` detail.

---

### Task 2: Build the calendar component and rewrite the section (GREEN)

**Files:**
- Create: `src/components/ui/git-hub-calendar.tsx`
- Modify: `src/components/sections/github-contributions.tsx` (complete replacement; keeps `export default function GitHubContributions` imported by `page.tsx:15`)

**Interfaces:**
- Consumes: `public` contributions API (Task 1's verify script pins the DOM contracts).
- Produces: `GitHubCalendar({ data, className }: { data: ContributionDay[]; className?: string })` and `interface ContributionDay { date: string; count: number }` from `@/components/ui/git-hub-calendar`; DOM: `[data-date]`/`[data-count]` on day cells, `[role="tooltip"]` for the tooltip, `[data-calendar-scroll]` on the horizontal scroller, `role="img"` + `aria-label` on the calendar root.

- [ ] **Step 1: Create `src/components/ui/git-hub-calendar.tsx`**

The visual details below are not determined by the tests, so the full structure is specified (this mirrors the 21st.dev demo's behaviour: 7-row grid-flow-col, `repeat(weeks, minmax(0, 1fr))` columns, `ceil(count / max × 4)` levels, tooltip clamped to the grid width):

```tsx
"use client";

import { useLayoutEffect, useRef, useState } from "react";

export interface ContributionDay {
  date: string;
  count: number;
}

const LEVEL_CLASSES = [
  "bg-foreground/[0.08]",
  "bg-foreground/25",
  "bg-foreground/45",
  "bg-foreground/70",
  "bg-foreground",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const monthFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  timeZone: "UTC",
});

const toUTC = (date: string) => new Date(`${date}T00:00:00Z`);

export function GitHubCalendar({
  data,
  className,
}: {
  data: ContributionDay[];
  className?: string;
}) {
  const [tip, setTip] = useState<{ x: number; label: string } | null>(null);
  const [tipLeft, setTipLeft] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const days = [...data].sort((a, b) => a.date.localeCompare(b.date));
  const max = Math.max(1, ...days.map((day) => day.count));
  const levelOf = (count: number) =>
    count === 0 ? 0 : Math.max(1, Math.ceil((count / max) * 4));

  const startPad = days.length ? toUTC(days[0].date).getUTCDay() : 0;
  const cells: (ContributionDay | null)[] = [
    ...Array<null>(startPad).fill(null),
    ...days,
    ...Array<null>((7 - ((startPad + days.length) % 7)) % 7).fill(null),
  ];
  const weeks = Math.max(1, Math.ceil(cells.length / 7));

  const months: { col: number; label: string }[] = [];
  let previousMonth = -1;
  for (let week = 0; week < weeks; week++) {
    const firstReal = cells.slice(week * 7, week * 7 + 7).find(Boolean);
    if (!firstReal) continue;
    const month = toUTC(firstReal.date).getUTCMonth();
    if (month !== previousMonth) {
      months.push({ col: week, label: monthFormatter.format(toUTC(firstReal.date)) });
      previousMonth = month;
    }
  }

  useLayoutEffect(() => {
    if (!tip || !gridRef.current || !tipRef.current) return;
    const half = tipRef.current.offsetWidth / 2;
    setTipLeft(Math.min(Math.max(tip.x, half), gridRef.current.offsetWidth - half));
  }, [tip]);

  const total = days.reduce((sum, day) => sum + day.count, 0);
  const range = days.length
    ? `${days[0].date} to ${days[days.length - 1].date}`
    : "no data";

  const showTip = (
    event: React.MouseEvent<HTMLSpanElement>,
    day: ContributionDay,
  ) => {
    const grid = gridRef.current;
    if (!grid) return;
    const cell = event.currentTarget.getBoundingClientRect();
    const box = grid.getBoundingClientRect();
    setTip({
      x: cell.left - box.left + cell.width / 2,
      label: `${day.count === 0 ? "No" : day.count} contribution${day.count === 1 ? "" : "s"} on ${dateFormatter.format(toUTC(day.date))}`,
    });
  };

  return (
    <div
      className={className}
      role="img"
      aria-label={`GitHub contributions from ${range}: ${total} contributions`}
    >
      <div className="flex gap-2">
        <div className="flex flex-col text-[9px] leading-none text-muted-foreground">
          <div className="mb-1 h-3" aria-hidden />
          <div className="grid flex-1 grid-rows-7 gap-[2px]">
            {WEEKDAYS.map((day, index) => (
              <span key={day} className="flex items-center justify-end pr-0.5">
                {index % 2 === 1 ? day.slice(0, 3) : ""}
              </span>
            ))}
          </div>
        </div>
        <div className="min-w-0 flex-1 overflow-x-auto scrollbar-none" data-calendar-scroll>
          <div className="min-w-[560px]">
            <div className="relative mb-1 h-3">
              {months.map(({ col, label }) => (
                <span
                  key={`${label}-${col}`}
                  className="absolute top-0 text-[10px] leading-none text-muted-foreground"
                  style={{ left: `${(col / weeks) * 100}%` }}
                >
                  {label}
                </span>
              ))}
            </div>
            <div ref={gridRef} className="relative">
              {tip && (
                <div
                  ref={tipRef}
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full z-10 mb-1.5 whitespace-nowrap rounded-md border border-border bg-background px-2 py-1 text-[11px] leading-none text-foreground shadow-md"
                  style={{ left: tipLeft, transform: "translateX(-50%)" }}
                >
                  {tip.label}
                </div>
              )}
              <div
                className="grid grid-flow-col grid-rows-7 gap-[2px]"
                style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
                onMouseLeave={() => setTip(null)}
              >
                {cells.map((day, index) =>
                  day ? (
                    <span
                      key={day.date}
                      data-date={day.date}
                      data-count={day.count}
                      className={`aspect-square w-full rounded-[1.5px] transition-colors duration-150 hover:ring-1 hover:ring-foreground/30 ${LEVEL_CLASSES[levelOf(day.count)]}`}
                      onMouseEnter={(event) => showTip(event, day)}
                    />
                  ) : (
                    <span
                      key={`pad-${index}`}
                      aria-hidden
                      className="aspect-square w-full rounded-[1.5px]"
                    />
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <span>Less</span>
        {LEVEL_CLASSES.map((cellClass) => (
          <span key={cellClass} className={`h-[11px] w-[11px] rounded-[2px] ${cellClass}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Replace `src/components/sections/github-contributions.tsx`**

```tsx
import Link from "next/link";
import { ArrowUpRight, Github } from "lucide-react";
import {
  GitHubCalendar,
  type ContributionDay,
} from "@/components/ui/git-hub-calendar";

const CONTRIBUTIONS_API =
  "https://github-contributions-api.jogruber.de/v4/janvibuilds?y=last";

interface ContributionsResponse {
  total: Record<string, number>;
  contributions: { date: string; count: number; level: number }[];
}

async function getContributions(): Promise<{
  days: ContributionDay[];
  total: number;
} | null> {
  try {
    const response = await fetch(CONTRIBUTIONS_API, {
      next: { revalidate: 3600 },
    });
    if (!response.ok) return null;
    const data: ContributionsResponse = await response.json();
    const days = data.contributions
      .slice(-365)
      .map(({ date, count }) => ({ date, count }));
    return { days, total: days.reduce((sum, day) => sum + day.count, 0) };
  } catch {
    return null;
  }
}

export default async function GitHubContributions() {
  const contributions = await getContributions();

  return (
    <section id="github">
      <div className="flex items-center py-2 px-4 border-b border-dashed border-border">
        <h2 className="text-2xl font-semibold flex items-center">github.</h2>
      </div>

      {contributions ? (
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-muted-foreground">
              {contributions.total.toLocaleString("en")} contributions in the
              last year
            </p>
            <Link
              href="https://github.com/janvibuilds"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:text-link transition-colors inline-flex items-center gap-1"
            >
              View GitHub
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <GitHubCalendar data={contributions.days} />
        </div>
      ) : (
        <div className="p-4 text-center">
          <p className="text-sm text-muted-foreground mb-2">
            GitHub activity unavailable
          </p>
          <Link
            href="https://github.com/janvibuilds"
            target="_blank"
            rel="noopener noreferrer"
            className="btn px-3 py-2 text-sm inline-flex items-center gap-2"
          >
            <Github className="w-4 h-4" />
            View GitHub
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </section>
  );
}
```

- [ ] **Step 3: Run verification (GREEN)**

Run: `node .verify-github.mjs; echo "exit: $?"`
Expected: exit 0, all checks PASS. If a check fails, decide product-bug vs test-bug: fix the test only when its expectation is demonstrably wrong (record the justification in one line), otherwise fix the product. Screenshots land in the temp dir.

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/git-hub-calendar.tsx src/components/sections/github-contributions.tsx
git commit -m "feat: rebuild GitHub contributions calendar with real data"
```

---

### Task 3: Final gates, screenshots, footprint

**Files:**
- No new files; re-run gates, eyeball screenshots, tick this plan.

- [ ] **Step 1: Production build**

Run: `npm run build`
Expected: exit 0. Note the `/` route line: with the hourly fetch revalidate it should show an ISR revalidate of 1h (or static with a revalidate column). Record what it shows.

- [ ] **Step 2: Full verify + visual comparison**

Run: `node .verify-github.mjs` → exit 0.
Then view the four screenshots with the `read` tool (`github-desktop-dark.png`, `github-desktop-light.png`, `github-tablet.png`, `github-mobile.png`) against the neighbouring sections' design language and the old section's screenshots: month labels aligned, cells compact and consistent, tooltip legible, mono ramp readable in both themes, no awkward wrapping, no overflow. Fix any visual deviation (product change → re-run Task 2 Step 3–4 and re-commit).

- [ ] **Step 3: Footprint check**

Run: `git status --porcelain`
Expected beyond the user's pre-existing files (`src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`, `.verify-filter.mjs`, `.verify-skills.mjs`, `.verify-writing.mjs`, `.verify-footer.mjs`, `.crop-ref.mjs`, `public/*.png` reference images, `.superpowers/`): only `.verify-github.mjs` (untracked, by convention) and `docs/superpowers/plans/2026-12-08-github-calendar-redesign.md` (about to be ticked). Nothing else.

- [ ] **Step 4: Tick plan checkboxes and commit**

Check every `- [x]` in this file, then:

```bash
git add docs/superpowers/plans/2026-12-08-github-calendar-redesign.md
git commit -m "docs: tick GitHub calendar plan checkboxes"
```
