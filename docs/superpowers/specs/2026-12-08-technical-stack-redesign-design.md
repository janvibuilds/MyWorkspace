# Design: Technical Stack section redesign (reference-driven, monochrome icons)

**Date:** 2026-12-08 · **Size:** small change · **Approaches:** monochrome icons + pill badges + `text-4xl` heading (approved by user)

## Intent

Redesign the existing **Technical Stack** section (`#skills`) to follow the composition of the attached reference (`public/Modern Technical Stack Portfolio Section.png`): a large editorial heading over six numbered category rows with monochrome technology badges — while keeping the portfolio's visual identity, the section's `id`, and its position on the page exactly as they are.

## Goals

- **Header (reference composition, site styling):** small uppercase eyebrow `TECHNICAL STACK` with a thin hairline rule extending right (`--border` token), large heading `Technical stack.` at `text-4xl font-semibold` (Bricolage), subtitle `Tools and technologies I work with.` (`text-sm text-muted-foreground`).
- **Six rows**, exactly these categories/technologies — nothing added:
  1. `01` Languages — TypeScript, JavaScript, Rust, Java, Python
  2. `02` Frontend — React, Next.js, Tailwind CSS
  3. `03` Backend — Node.js, Express, NestJS, GraphQL
  4. `04` Database & Cloud — PostgreSQL, MongoDB, Redis, Supabase, AWS
  5. `05` Blockchain & DevOps — Stellar, Soroban, Docker, GitHub Actions, Linux
  6. `06` Tools & Design — VS Code, Postman, Figma
- **Row anatomy:** muted numbered index (left) → category name → **dashed** vertical divider → badges (right, wrapping) → **thin solid** horizontal separators between rows (`--border` token both).
- **Badges:** monochrome brand icon + name; compact padding; subtle background (`--muted`); thin border (`--border`); consistent height; **pill radius** (`rounded-full`); hover transitions background/border to the existing accent (`--border-hover` green) — same behavior as the site's `.badge`, no glow, no extra animation.
- **Icons:** monochrome, `currentColor`-driven, theme-adaptive (black in light mode, white in dark): `react-icons` (already installed — zero new deps): `si` set for 21 techs, `FaJava`/`FaAws` (FA6 brands) for Java/AWS, `TbBrandVscode` for VS Code, plus **one local SVG** `public/tech/soroban.svg` (Soroban is in no icon set). Icons decorative (`aria-hidden`), names carried as text.
- **Responsive:** desktop/tablet keep the two-column row (category | badges, badges wrap); mobile stacks category above badges; **no horizontal overflow at any width**.
- **Data-driven:** grouped `TECH_STACK` constant replaces the flat `SKILLS` list in `constants/data.ts` (its only consumer is `skills.tsx` — verified); shape: `{ index, category, items: [{ name, icon }] }` where `icon` is a react-icons component reference or a local `src` path.
- **Accessibility:** `<section id="skills">` → `h2` → rows as a semantic list (`ul`/`li`); badge names are real text; hover effects are purely visual (badges are not interactive controls, so nothing steals focus).

## Non-goals

- No changes to any other section, `page.tsx`, navbar, command palette, or global theme.
- No new dependencies; no `next.config.ts` changes (the `skillicons.dev` remote pattern stays even though this section stops using it — other code may).
- No edits to global `.badge`/`.btn` styles or `globals.css`.
- No emoji, no colorful badges, no oversized icons, no glowing effects.

## Approaches considered (decided with user)

| # | Decision | Options | Choice |
|---|----------|---------|--------|
| 1 | Icon system | **A** = monochrome `react-icons` + local Soroban SVG · **B** = keep colorful skillicons + local SVGs | **A** — matches the reference, zero new deps, theme-adaptive, removes runtime dependency on skillicons.dev for this section |
| 2 | Badge radius | **A** = pill (`rounded-full`) like reference · **B** = site's 8px `.badge` radius | **A** — new component; pill geometry is defining to the reference's rows; existing `.badge` untouched |
| 3 | Heading scale | **A** = `text-4xl` (36px) semibold · **B** = reference's ~72px display size · **C** = site's `text-2xl` | **A** — user asked for a "Large heading"; 72px would crowd the 768px column; `text-2xl` ignores the explicit request |

## Decisions (as agreed)

- **Files:** rewrite `src/components/sections/writing`-style server component in place — `src/components/sections/skills.tsx` (same default export name `Skills`, same `<section id="skills">`, same position); replace `SKILLS` with `TECH_STACK` in `src/app/constants/data.ts`; add `public/tech/soroban.svg`. `page.tsx` is **not** touched.
- **Row grid:** desktop/tablet — flex row: index (`w-8 text-xs text-muted-foreground tabular-nums`), category (`w-36 shrink-0 text-sm font-medium`), badges container (`flex-1 flex-wrap gap-2 border-l border-dashed border-border pl-4`); rows wrapper gets `border-y border-border divide-y divide-border` (solid thin separators per spec). Mobile (`<640px`): rows become stacked (`flex-col gap-2`), vertical dashed divider removed (`border-l-0`), category sits above the wrapping badges.
- **Badge:** `inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 py-1 pl-2 pr-3 text-xs font-medium text-foreground transition-colors duration-200 hover:border-border-hover hover:bg-hover-bg` with icon `w-4 h-4 shrink-0`.
- **Header block:** `px-4 py-4 border-b border-dashed border-border` (matches neighboring section bars); eyebrow row `flex items-center gap-3` with `text-[11px] uppercase tracking-[0.18em] text-muted-foreground` + `h-px flex-1 bg-border`.
- **Soroban asset:** fetch the official Soroban mark SVG (Stellar brand assets), sanitize to a single-color `currentColor`-safe path, save to `public/tech/soroban.svg`, rendered as `<img>` sized like the other icons; fallback if no official asset is obtainable: hand-trace the hexagonal mark from the reference and note it in the ledger as a ruling.
- **Verification:** `.verify-skills.mjs` (puppeteer-core, same skeleton as `.verify-writing.mjs`, against the running dev server): `#skills` id and position (after `#writing`, before `#github`), exactly 6 rows with correct index/category/tech names (25 badges total), icons render (24 react-icons SVGs + 1 img), two-column layout ≥768px / stacked ≤640px, **`document.scrollWidth ≤ innerWidth` at 375px (no horizontal overflow)**, badge hover changes border color, both themes (icons readable = foreground color), zero console errors, screenshots at desktop/tablet/mobile + dark for eyeballing against the reference and neighboring sections.
- **Gates (carried rulings):** no lint available repo-wide (broken pre-existing) → `npx tsc --noEmit` + `npm run build` + verify script; explicit-path commits only (user's uncommitted files untouched).

## Constraints

- Tokens only for color (`border`, `border-hover`, `muted`, `hover-bg`, `foreground`, `muted-foreground`, `background`); no raw hex.
- Exact copy: eyebrow `TECHNICAL STACK`, heading `Technical stack.`, subtitle `Tools and technologies I work with.`; category and technology names exactly as listed above.
- File footprint: 2 modified source files + 1 new SVG + 1 untracked verify script.

## Verification

- `npx tsc --noEmit` and `npm run build` pass.
- `.verify-skills.mjs` all checks pass; screenshots eyeballed side-by-side with the reference image and with the neighboring Writing/GitHub sections.
- `git status` shows only the user's pre-existing modified/untracked files beyond this footprint; no other section file in the diff.
