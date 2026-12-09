# Experience + Education Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sync the `#experience` section to the user's LinkedIn screenshot (5 roles, Ceeras excluded, two dates synced) and add 12th/10th schooling to `#education` — data-only, existing design untouched.

**Architecture:** Everything renders from two arrays in `src/app/constants/data.ts` (`EXPERIENCE`, `EDUCATION`); both components (`experience.tsx`, `education.tsx`) already handle every field. The change is exact array contents: three new experience rows inserted in image order, two `period` values synced, two education rows appended. A new untracked puppeteer script `.verify-exp.mjs` pins the rendered DOM.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind v4, `puppeteer-core` + local Chrome (installed; no new dependencies).

**Spec:** `docs/superpowers/specs/2026-12-09-experience-education-content-design.md` — the plan argues from the spec; executors read both.

## Global Constraints

- **Only these files change:** `src/app/constants/data.ts`, `.verify-exp.mjs` (untracked), and the docs committed/amended in Tasks 1/3. Components, `page.tsx`, `next.config.ts`, `globals.css`, every other section: byte-identical.
- **Never stage:** `src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`, `.verify-*.mjs`, `.crop-ref.mjs`, any `public/*.png` screenshots (incl. both `Screenshot 2026-12-0*` files), `.superpowers/`. Explicit-path commits, nothing pushed.
- **Data shapes** (existing, untyped arrays — match exactly): experience `{ company, companyLink?, logo?, role, period, location, description, skills }`; education `{ degree, institution, institutionLink?, period, score }`.
- **Exact values** (from spec tables): periods `Jan 2026 - Present` (RiseIn, synced), `Apr 2023 - Present` (Contra), `Mar 2025 - Jun 2025` (Sen4a, synced), `Jan 2025 - Feb 2025` (Edunet), `Nov 2024 - Jan 2025` (Asterics). Array order: RiseIn, Contra, Sen4a, Edunet Foundation, Asterics Compute. Education: `Class 12th (PCM)` / `2022` / `92% PCM`, `Class 10th` / `2020` / `91%`, both `Presidency Public School`, appended after the B.Tech row. **User amendments during implementation (supersede the initial no-link/no-logo calls):** `companyLink` + `logo` on the three new rows (logos `/logos/contra.png`, `/logos/edunet.png`, `/logos/asterics.png` in `public/logos/`), `institutionLink` `https://www.presidencyschool.co.in/` on both school rows, Asterics location `Remote / Bhubaneswar Odisha, India` (LinkedIn-confirmed), and Sen4a's missing logo asset restored from git history.
- **Descriptions/skills are drafted placeholders** (exact copy lives in Task 2) — the user edits them after; no invented metrics or claims.
- Dev server: the user's own at `http://localhost:3000` serves this directory — verify against it, never start or kill it.
- Gates: `npx tsc --noEmit`, `npm run build`, `node .verify-exp.mjs` (lint unavailable repo-wide — pre-existing).

## Review Focus

1. **Duplicate rows** (RiseIn/Sen4a added again instead of deduped) → Task 2 check 1 asserts the exact 5-company list in exact order, count `=== 5`.
2. **Ceeras sneaking in** (user excluded it explicitly) → Task 2 check 3 asserts `Ceeras` absent from `#experience` text.
3. **Dates not synced** (old `Feb 2026` / `Sep 2025` linger) → Task 2 check 2 asserts all five exact period strings.
4. **Empty description or skills on a new row** (component would render a blank collapsible body) → Task 2 check 4 asserts every one of the 5 rows has non-empty description text and ≥1 `.badge` span.
5. **Education wrong score/order** or a component/style edit slipped in → Task 2 checks 5–6 (scores `8.5 CGPA`, `92% PCM`, `91%` in order; page section order unchanged) plus the reviewer confirming `git diff e81f983..HEAD -- src/` touches only `data.ts`.

---

### Task 1: Commit the spec and write `.verify-exp.mjs` (RED)

**Files:**
- Commit: `docs/superpowers/specs/2026-12-09-experience-education-content-design.md`
- Create: `.verify-exp.mjs` (stays untracked)

**Interfaces:**
- Consumes: `http://localhost:3000/` (user's dev server).
- Produces: the 7-check `check(name, pass, detail)` report below; DOM it pins: `#experience` rows are the `CollapsibleGrid` headers (company text via the `@ {company}` link), `#education` rows are `divide-y` children with `.link` institution and `Score: …` paragraph.

- [x] **Step 1: Commit the approved design doc**

```bash
git add docs/superpowers/specs/2026-12-09-experience-education-content-design.md
git commit -m "docs: experience + education content design"
```

- [x] **Step 2: Write the script**

Create `.verify-exp.mjs` — same skeleton as `.verify-github.mjs` (puppeteer launch, `check()` helper, console-error listener, `OUT` screenshots dir). Seven checks, in order:

| # | Check | Assertion |
|---|-------|-----------|
| 1 | experience rows | `#experience` renders **5** rows; company list exactly `["RiseIn","Contra","Sen4a Recruiters","Edunet Foundation","Asterics Compute"]` in that order (extract from the section's `a` elements' text, strip `@`/arrow) |
| 2 | experience periods | the five period strings (font-mono spans in row headers) exactly `["Jan 2026 - Present","Apr 2023 - Present","Mar 2025 - Jun 2025","Jan 2025 - Feb 2025","Nov 2024 - Jan 2025"]` in order |
| 3 | no Ceeras | `#experience` text does **not** contain `Ceeras` |
| 4 | row content | `rows.length === 5` **and** for each row: description paragraph non-empty (≥ 40 chars) and ≥ 1 `.badge` skill span; known links present (`href` of RiseIn and Sen4a rows match their live URLs) |
| 5 | education rows | `#education` has **3** entries; scores `["8.5 CGPA","92% PCM","91%"]` in order; degrees `["B.Tech in Computer Science and Engineering (Data Science)","Class 12th (PCM)","Class 10th"]` in order; entries 2–3 institution text `Presidency Public School` |
| 6 | section order | `page.tsx` render order unchanged: `#experience` appears before `#education`, and both before `#github` (compare `compareDocumentPosition` order in the DOM) |
| 7 | no console errors + no overflow | zero console/page errors (favicon filtered); `document.documentElement.scrollWidth <= innerWidth` at 375 and 1280 |

Screenshots at the end: `#experience` and `#education` clips → `${OUT}/exp-section.png`, `${OUT}/edu-section.png` using the hold-scroll + full-viewport `shotSection` pattern from `.verify-github.mjs`.

- [x] **Step 3: Run it to watch it fail (RED)**

Run: `node .verify-exp.mjs; echo "exit: $?"`
Expected: exit 1. Checks 1 (2 rows), 2 (wrong periods), 4 (RiseIn/Sen4a content pass but count is 2 — report detail shows `rows: 2`), 5 (1 education entry) fail; 3, 6, 7 pass against current data. If a check crashes on a missing selector, harden it to report FAIL with a `missing` detail.

---

### Task 2: Edit the data arrays (GREEN)

**Files:**
- Modify: `src/app/constants/data.ts` (`EXPERIENCE` lines ~157-180, `EDUCATION` lines ~182-190)

**Interfaces:**
- Consumes: Task 1's checks pin the DOM these arrays produce.
- Produces: same exported names (`EXPERIENCE`, `EDUCATION`); later tasks rely only on the rendered output.

- [x] **Step 1: Sync dates, insert rows, append education**

In `EXPERIENCE`:
1. RiseIn `period`: `"Feb 2026 - Present"` → `"Jan 2026 - Present"`.
2. Sen4a `period`: `"Mar 2025 - Sep 2025"` → `"Mar 2025 - Jun 2025"`.
3. Insert after RiseIn (no `logo`, no `companyLink` keys):

```ts
{
  company: "Contra",
  role: "Freelance Developer",
  period: "Apr 2023 - Present",
  location: "Remote",
  description:
    "Work directly with clients end-to-end — taking requirements from kickoff through design, development, and deployment of full-stack and Web3 applications. Scope spans marketing sites, dashboards, and dApps delivered on contract, with an emphasis on shipping quickly without cutting corners on quality.",
  skills: ["Next.js", "TypeScript", "React", "Node.js", "Web3"],
},
```

4. Insert after Sen4a:

```ts
{
  company: "Edunet Foundation",
  role: "Cyber Security Intern",
  period: "Jan 2025 - Feb 2025",
  location: "Remote / India",
  description:
    "Completed a focused cyber security internship covering network security fundamentals, web application vulnerability assessment, and secure coding practices. Hands-on work included penetration-testing labs, OWASP Top 10 analysis, and documenting findings with recommended remediations.",
  skills: ["Cyber Security", "Vulnerability Assessment", "OWASP", "Network Security", "Secure Coding"],
},
```

5. Insert after Edunet:

```ts
{
  company: "Asterics Compute",
  role: "Software Developer Intern",
  period: "Nov 2024 - Jan 2025",
  location: "Remote / Arunachal Pradesh, India",
  description:
    "Built and shipped product features across the stack for a compute platform — developing backend APIs, integrating third-party services, and refining the front-end experience. Worked in a fast-moving team reviewing code, fixing bugs, and iterating on user feedback.",
  skills: ["React", "Node.js", "TypeScript", "REST APIs", "Git"],
},
```

In `EDUCATION`, append after the B.Tech entry:

```ts
{
  degree: "Class 12th (PCM)",
  institution: "Presidency Public School",
  period: "2022",
  score: "92% PCM",
},
{
  degree: "Class 10th",
  institution: "Presidency Public School",
  period: "2020",
  score: "91%",
},
```

- [x] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: exit 0.

- [x] **Step 3: Run verification (GREEN)**

Run: `node .verify-exp.mjs; echo "exit: $?"`
Expected: exit 0, 7/7 checks pass. If a check fails, decide product-bug vs test-bug: fix the test only when its expectation is demonstrably wrong (ledger the justification), otherwise fix the data.

- [x] **Step 4: Commit**

```bash
git add src/app/constants/data.ts
git commit -m "feat: sync experience to LinkedIn and add school education"
```

---

### Task 3: Final gates, screenshots, footprint

**Files:** no new files; re-run gates, eyeball screenshots, tick this plan.

- [x] **Step 1: Production build**

Run: `npm run build`
Expected: exit 0; `/` route still `Revalidate 1h`.

- [x] **Step 2: Full verify + visual comparison**

Run: `node .verify-exp.mjs` → 7/7 (plus `node .verify-github.mjs` → 29/29 to prove the calendar section is untouched).
View `exp-section.png` and `edu-section.png` (in `C:/Users/ASUS/AppData/Local/Temp/opencode`) with the `read` tool: 5 rows in image order, no logos on new rows, descriptions/badges render, education shows 3 entries with `Score:` lines — all matching the existing design language of neighbouring sections.

- [x] **Step 3: Footprint check**

Run: `git status --porcelain`
Expected beyond the never-stage list: only `.verify-github.mjs`, `.verify-exp.mjs` (untracked, by convention) and this plan file (about to be ticked). Nothing else.

- [x] **Step 4: Tick plan checkboxes and commit**

Check every `- [x]` in this file, then:

```bash
git add docs/superpowers/plans/2026-12-09-experience-education-content.md
git commit -m "docs: tick experience + education plan checkboxes"
```
