# Technical Stack Section Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the existing `#skills` section into six numbered category rows with monochrome technology badges, following the reference image's composition while keeping the portfolio's visual identity, the section's id, and its position on the page.

**Architecture:** Replace the flat `SKILLS` string array with a grouped `TECH_STACK` constant (six rows × items with name + icon reference), rewrite `skills.tsx` in place as a server component rendering header + row list, and add one local SVG for Soroban (no icon set carries it). Icons come from the already-installed `react-icons` (zero new deps), monochrome via `currentColor`.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS 4, react-icons (installed), puppeteer-core (installed) for verification.

**Spec:** `docs/superpowers/specs/2026-12-08-technical-stack-redesign-design.md`

## Global Constraints

- Section keeps `<section id="skills">`, default export `Skills`, and its position in `page.tsx` (after `#writing`, before `#github`); **`page.tsx` is never modified**.
- Exact copy: eyebrow `TECHNICAL STACK`, heading `Technical stack.`, subtitle `Tools and technologies I work with.`
- Exactly these six rows and 25 technologies — nothing added, nothing renamed:
  1. `01` Languages — TypeScript, JavaScript, Rust, Java, Python
  2. `02` Frontend — React, Next.js, Tailwind CSS
  3. `03` Backend — Node.js, Express, NestJS, GraphQL
  4. `04` Database & Cloud — PostgreSQL, MongoDB, Redis, Supabase, AWS
  5. `05` Blockchain & DevOps — Stellar, Soroban, Docker, GitHub Actions, Linux
  6. `06` Tools & Design — VS Code, Postman, Figma
- Colors only via existing tokens: `border`, `border-hover`, `muted`, `hover-bg`, `foreground`, `muted-foreground`, `background`. No raw hex, no `globals.css` edits.
- No new dependencies; no emoji; no colorful/oversized icons; no glow effects.
- No other section file touched; user's uncommitted files (`src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`, `.verify-filter.mjs`, screenshots, reference PNG) never staged.
- Lint unavailable repo-wide (pre-existing breakage) → gates are `npx tsc --noEmit` + `npm run build` + `.verify-skills.mjs`.
- Commits use explicit paths only, on `master` (user consent given 2026-12-08).

## Review Focus

Input classes/failure modes no single task's gate exercises — each gets a test in Task 4:

1. **Horizontal overflow on narrow screens** (user explicitly forbade it) → test: `document.scrollWidth <= window.innerWidth` at 375px.
2. **Long category names (`Database & Cloud`, `Blockchain & DevOps`) colliding with badges at tablet width** → test: at 768px, no row has overlapping category/badge bounding boxes, and category never wraps into the badge column (`category.right <= badges.left`).
3. **Soroban `<img>` 404 or invisible in one theme** (string-path icon branch differs from react-icons branch) → test: `img.naturalWidth > 0` and icon pixel color contrasts with badge background in BOTH light and dark themes.
4. **Section identity/position regression** (nav anchor, URL hash, ordering) → test: `#skills` exists, follows `#writing`, precedes `#github`, and `#skills` heading hierarchy is `h2`.
5. **Wrong tech set/name drift** (spec: "Do not add technologies I haven't listed") → test: exact per-row name arrays and total badge count = 25.

---

### Task 1: Soroban icon asset

**Files:**
- Create: `public/tech/soroban.svg`

**Interfaces:**
- Produces: `/tech/soroban.svg` — single-path, monochrome SVG sized to render at 16×16 alongside react-icons glyphs; consumed by Task 3's data (`icon: "/tech/soroban.svg"`).

- [x] **Step 1: Create the Soroban SVG**

Fetch the official Soroban mark from Stellar brand assets (try `https://stellar.org/brand` / Stellar developers brand kit, or the soroban docs static assets). Save a sanitized single-color `<svg>` (viewBox square, one `<path>` filled `#000` — recolors to black; dark-mode readability addressed in Step 3) to `public/tech/soroban.svg`. If no official asset is obtainable, hand-trace the hexagonal Soroban mark from the reference image (`public/Modern Technical Stack Portfolio Section.png`) and record that substitution as a `Ruling:` line in the ledger.

- [x] **Step 2: Verify the file**

Run: `file public/tech/soroban.svg && head -c 300 public/tech/soroban.svg`
Expected: XML/SVG data; contains `<svg` and at least one `<path`; no scripts, no external references.

- [x] **Step 3: Verify dark-theme readability**

The badge renders the SVG via `<img>` (which cannot inherit `currentColor`), so the mark must be visible on the dark badge background. Verify by opening the file: if the mark is a solid dark fill, ALSO record in the ledger that Task 3 must render it with `opacity`/`filter` handling OR (preferred, decided here) Task 3 uses an `<img>` inside a badge whose `bg-muted/40` in dark mode is near-black — therefore save the SVG with `fill="#888"` (mid-gray, readable on both light `hsl(0 0% 96%)` and dark `hsl(0 0% 10%)` badge backgrounds) as the final value.

Run: `grep -o 'fill="[^"]*"' public/tech/soroban.svg | head -1`
Expected: `fill="#888"` (or the traced mark's equivalent single fill).

- [x] **Step 4: Commit**

```bash
git add public/tech/soroban.svg
git commit -m "add soroban icon asset"
```

---

### Task 2: `TECH_STACK` data constant

**Files:**
- Modify: `src/app/constants/data.ts` (replace the `SKILLS` block, lines ~54-91)

**Interfaces:**
- Consumes: `IconType` from `react-icons` (type-only import).
- Produces (consumed by Task 3):

```ts
export interface TechItem {
  name: string;              // display name, exactly as in Global Constraints
  icon: IconType | string;   // react-icons component, or "/tech/soroban.svg" for Soroban
}
export interface TechCategory {
  index: string;             // "01".."06"
  category: string;          // e.g. "Database & Cloud"
  items: TechItem[];
}
export const TECH_STACK: TechCategory[];  // exactly 6 entries, 25 items total
```

`SKILLS` is deleted in this task (its only consumer is rewritten in Task 3 — order enforced below).

- [x] **Step 1: Write the RED check**

Replace the `SKILLS` export in `data.ts` with `export const TECH_STACK: TechCategory[] = [];` (types declared, empty array) and add a temporary file `src/app/constants/tech-stack.redcheck.tsx`:

```tsx
import { TECH_STACK } from "@/app/constants/data";
const first = TECH_STACK[0];
export const idx: string = first.index;
export const name: string = first.items[0].name;
```

Run: `npx tsc --noEmit`
Expected: FAIL — `src/components/sections/skills.tsx` errors with `Cannot find name 'SKILLS'` / has no exported member (the old consumer still imports the deleted constant). This is the RED: data shape absent from the consumer's perspective.

- [x] **Step 2: Implement `TECH_STACK`**

In `data.ts`, add `import type { IconType } from "react-icons";` at top and fill `TECH_STACK` with the six categories verbatim from Global Constraints. Icon mapping (all verified present in installed react-icons):

| Tech | Icon |
|---|---|
| TypeScript, JavaScript, Rust, Python, React, Next.js, Tailwind CSS, Node.js, Express, NestJS, GraphQL, PostgreSQL, MongoDB, Redis, Supabase, Stellar, Docker, GitHub Actions, Linux, Postman, Figma | `SiTypescript`, `SiJavascript`, `SiRust`, `SiPython`, `SiReact`, `SiNextdotjs`, `SiTailwindcss`, `SiNodedotjs`, `SiExpress`, `SiNestjs`, `SiGraphql`, `SiPostgresql`, `SiMongodb`, `SiRedis`, `SiSupabase`, `SiStellar`, `SiDocker`, `SiGithubactions`, `SiLinux`, `SiPostman`, `SiFigma` (all from `react-icons/si`) |
| Java | `FaJava` (`react-icons/fa6`) |
| AWS | `FaAws` (`react-icons/fa6`) |
| VS Code | `TbBrandVscode` (`react-icons/tb`) |
| Soroban | `"/tech/soroban.svg"` (string path) |

Keep the file's "EDIT THIS FILE" comment spirit: replace the old skillicons-slug comment with a one-line note that icons are react-icons components (or a local path).

- [x] **Step 3: Remove the temp consumer, run gates**

Delete `src/app/constants/tech-stack.redcheck.tsx` (it type-checked the shape in Step 1's run; skills.tsx still fails until Task 3 — so instead: keep the redcheck file, and re-add a minimal `SKILLS` stub? **No** — decided order: the redcheck proves the shape, skills.tsx breakage is expected until Task 3 runs in the same session).

Run: `npx tsc --noEmit`
Expected: FAIL only in `src/components/sections/skills.tsx` (missing `SKILLS`) — zero errors in `data.ts` or the redcheck file. Record this expected-red state in the ledger before proceeding; Task 3 immediately follows in the same session (tasks 2→3 are one review unit if executed separately).

- [x] **Step 4: Commit**

```bash
git add src/app/constants/data.ts src/app/constants/tech-stack.redcheck.tsx
git commit -m "add grouped tech stack data"
```

(If executing with per-task review, fold Task 3's first step in before committing so `master` never has a red type-check — see Task 3 Step 1.)

---

### Task 3: Rewrite `skills.tsx`

**Files:**
- Modify: `src/components/sections/skills.tsx` (full rewrite, same file)
- Delete: `src/app/constants/tech-stack.redcheck.tsx`

**Interfaces:**
- Consumes: `TECH_STACK`, `TechItem`, `TechCategory` (Task 2).
- Produces: `<section id="skills">` with `h2` heading — unchanged export/position for `page.tsx`.

- [x] **Step 1: Implement the section**

Server component (no `"use client"`), default export `Skills`. Structure:

```tsx
import type { IconType } from "react-icons";
import { TECH_STACK, type TechItem } from "@/app/constants/data";

// Badge (inline within map; extracted only if it stays DRY):
// <li key={item.name} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 py-1 pl-2 pr-3 text-xs font-medium text-foreground transition-colors duration-200 hover:border-border-hover hover:bg-hover-bg">
//   {typeof item.icon === "string"
//     ? <img src={item.icon} alt="" aria-hidden="true" width={16} height={16} className="w-4 h-4 shrink-0" />
//     : <item.icon aria-hidden="true" className="w-4 h-4 shrink-0" />}
//   {item.name}
// </li>
```

Header block:

```tsx
<section id="skills">
  <div className="border-b border-dashed border-border px-4 py-4">
    <div className="flex items-center gap-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">TECHNICAL STACK</p>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </div>
    <h2 className="mt-2 text-4xl font-semibold">Technical stack.</h2>
    <p className="mt-1 text-sm text-muted-foreground">Tools and technologies I work with.</p>
  </div>
  <ul className="divide-y divide-border border-b border-border">
    {TECH_STACK.map((row) => (
      <li key={row.index} className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-start sm:gap-4">
        <div className="flex items-center gap-3 sm:w-48 sm:shrink-0">
          <span className="w-8 text-xs text-muted-foreground tabular-nums">{row.index}</span>
          <span className="text-sm font-medium">{row.category}</span>
        </div>
        <ul className="flex flex-wrap gap-2 sm:flex-1 sm:border-l sm:border-dashed sm:border-border sm:pl-4">
          {row.items.map((item) => {/* badge markup above */})}
        </ul>
      </li>
    ))}
  </ul>
</section>
```

Decisions locked (from spec): outer rows `divide-y divide-border` + `border-b` = thin solid horizontal separators; inner badge column `border-l border-dashed border-border` = dashed vertical divider (mobile: no `border-l`, stacked — `flex-col` base, `sm:` restores row); `w-48` on the index+category group instead of spec's `w-36` **only if** `Database & Cloud`/`Blockchain & DevOps` overflow at `sm` — measure at Step 3, default to spec `w-36`, widen if the overlap test at 768px fails (ledger any change).

- [x] **Step 2: Type-check + remove temp**

Delete `src/app/constants/tech-stack.redcheck.tsx`.

Run: `npx tsc --noEmit`
Expected: exit 0 — no `SKILLS` errors, no redcheck errors.

- [x] **Step 3: Verify on dev server (RED→GREEN for structure)**

The user's dev server runs at `http://localhost:3000` (never kill it). Run:

```bash
H="C:/Users/ASUS/AppData/Local/Temp/opencode/home.html"
curl -s --max-time 15 -o "$H" http://localhost:3000/
grep -c 'id="skills"' "$H"        # expected: 1
grep -o 'Technical stack\.' "$H" | wc -l   # expected: 1
grep -o 'skillicons.dev' "$H" | wc -l      # expected: 0 (old icons gone)
```

If dev server hasn't picked up changes after ~10s, re-curl (HMR lag), up to 5 tries.

- [x] **Step 4: Commit**

```bash
git add src/components/sections/skills.tsx src/app/constants/data.ts
git commit -m "redesign technical stack section as numbered rows"
```

(Include `data.ts` if Task 2's redcheck deletion left it dirty; explicit paths only.)

---

### Task 4: Verification script, gates, screenshots, docs

**Files:**
- Create: `.verify-skills.mjs` (untracked, by convention — like `.verify-writing.mjs`)
- Modify: `docs/superpowers/plans/2026-12-08-technical-stack-redesign.md` (this file — check off steps)
- Commit: spec + plan docs

**Interfaces:**
- Consumes: the live section on `http://localhost:3000`.
- Produces: pass/fail evidence for all Review Focus lines + screenshots.

- [x] **Step 1: Write `.verify-skills.mjs`**

Skeleton copied from `.verify-writing.mjs` (puppeteer-core, `C:/Program Files/Google/Chrome/Application/chrome.exe`, `waitUntil: "domcontentloaded"`, bounded image waits, scroll-into-view before measuring). Checks (each a `check(name, pass, detail)`):

1. **identity/position:** `#skills` exists; follows `#writing`; precedes `#github` (compareDocumentPosition); contains exactly one `h2` whose text is `Technical stack.`; eyebrow `TECHNICAL STACK`; subtitle `Tools and technologies I work with.`
2. **content (Review Focus 5):** `#skills > ul > li` count = 6; per-row: index text `01`–`06`, category exact, badge name array exactly `["TypeScript","JavaScript","Rust","Java","Python"]` / `["React","Next.js","Tailwind CSS"]` / `["Node.js","Express","NestJS","GraphQL"]` / `["PostgreSQL","MongoDB","Redis","Supabase","AWS"]` / `["Stellar","Soroban","Docker","GitHub Actions","Linux"]` / `["VS Code","Postman","Figma"]`; total badges = 25.
3. **icons (Review Focus 3):** total SVGs inside badges = 24; exactly one `img`; `img.naturalWidth > 0`; `img.getAttribute("src") === "/tech/soroban.svg"`; all badge icons `aria-hidden` (svg has `aria-hidden="true"`, img has `alt=""`).
4. **desktop 1280×900:** for each row, `badges.left >= category.right` (two-column); dashed divider present (`getComputedStyle(badgesEl).borderLeftStyle === "dashed"`); no overlap; screenshot `skills-desktop.png`.
5. **tablet 768×900 (Review Focus 2):** same two-column assertion at every row (category never collides with badges); badges wrap = badge container height > 40px in at least one row with 5 items; `scrollWidth <= innerWidth`; screenshot `skills-tablet.png`.
6. **mobile 375×800:** stacked = every row's badge-container top >= category bottom; `document.scrollWidth <= window.innerWidth` (Review Focus 1); no element overflows right edge (`max(right) <= innerWidth` for all badge elements); screenshot `skills-mobile.png`.
7. **hover:** resting badge border color → after `hover()` + 400ms, border-color changes (toward `--border-hover` green in light theme); background changes too.
8. **themes:** `setTheme(false)` then `(true)` (same helpers as writing script): badge icon contrasts with badge background in both (icon color ≠ badge bg color, and not `rgba(0,0,0,0)`); screenshot `skills-dark.png` in dark.
9. **errors:** zero console/page/request errors.

Run: `node .verify-skills.mjs`
Expected: all checks PASS, exit 0. (Tailwind v4 note: hover transitions read `border-color`/`background-color` — not `transform` — so no scale/translate pitfalls here.)

- [x] **Step 2: Eyeball screenshots vs reference + neighbors**

Use `read` on `skills-desktop.png`, `skills-tablet.png`, `skills-mobile.png`, `skills-dark.png`. Compare against `public/Modern Technical Stack Portfolio Section.png` (composition: header scale, row rhythm, badge alignment) and against the Writing section above / GitHub section below (spacing, dashed borders, type). If composition deviates visibly, fix classes in `skills.tsx`, re-run Step 1.

- [x] **Step 3: Production build + repo hygiene**

Run: `npm run build 2>&1 | tail -5` → exit 0, all routes intact.
Run: `git status --short` → only user's pre-existing files (`globals.css`, `janvi-wordmark.tsx`, `.verify-filter.mjs`, screenshots, reference PNG) plus `.verify-skills.mjs` untracked; no other section file modified.

- [x] **Step 4: Commit docs**

```bash
git add docs/superpowers/specs/2026-12-08-technical-stack-redesign-design.md docs/superpowers/plans/2026-12-08-technical-stack-redesign.md
git commit -m "add technical stack redesign spec and implementation plan"
```
