# Writing / Notes Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a data-driven Writing/Notes section (editorial intro + three article cards linking to dev.to) directly below the featured Projects section, using only existing design tokens and patterns.

**Architecture:** Three new files — a data module (`constants/articles.ts`), a presentational card (`ui/article-card.tsx`), and the section (`sections/writing.tsx`) — plus a two-line insertion in `page.tsx`'s sections array and a one-line re-export in `constants/data.ts`. Photos are curated locally into `public/articles/`. No config, dependency, or existing-section changes.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS 4, `next/image`, lucide-react — all already in the project.

**Spec:** `docs/superpowers/specs/2026-12-08-writing-notes-section-design.md`

## Global Constraints

- No new dependencies; no edits to `next.config.ts`, `package.json`, `globals.css`, or any existing section component.
- All colors via existing tokens only (`border`, `border-hover`, `muted`, `muted-foreground`, `background`, `foreground`, `link`) — no raw hex.
- Exact copy: eyebrow `WRITING / NOTES`; heading `Things I'm building and figuring out.`; description `Notes on products, engineering, Web3 and the details in between.`; action label `Read article`; three cards' category/title/description exactly as in the spec (Card 01/02/03).
- Grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3` (1 → 2 → 3 columns mobile → tablet → desktop).
- All three card `href`s: `https://dev.to/janvibuilds`, `target="_blank" rel="noopener noreferrer"`.
- **Repo has unrelated uncommitted user work (`src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`, `.verify-filter.mjs`, screenshot). NEVER stage these — every commit step lists explicit paths only.**
- This project has no test framework; verification = `npx tsc --noEmit`, `npm run lint`, `npm run build`, and a puppeteer-core script (`.verify-writing.mjs`, pattern copied from the user's existing `.verify-filter.mjs`; Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`; dev server on port 3001).

## Review Focus

1. **Unescaped JSX copy fails lint** (`I'm` in heading) — owned by Task 4: all copy passed as `{""}` expressions; `npm run lint` step gates it.
2. **Unrelated user changes get committed** — owned by every commit step: explicit `git add` paths only; Task 5 ends with `git status` asserting only the user's pre-existing files remain modified.
3. **Unequal card heights** when descriptions wrap differently — owned by Task 5: puppeteer asserts all card heights equal at 1280px.
4. **Stretched-link overlay misses click/hover zones** or blocks the image hover — owned by Task 5: `elementFromPoint` at card center and four corners resolves to the card's `<a>`; hover checks run on the card element.
5. **Chip/border unreadable in one theme** — owned by Task 5: script toggles `.dark` and asserts card border differs from page background and chip text contrast in both modes.

---

### Task 1: Curate and download the three article photos

**Files:**
- Create: `public/articles/orka-planning.jpg`, `public/articles/stellar-payments.jpg`, `public/articles/ux-details.jpg`

**Interfaces:**
- Produces: three local image paths referenced by Task 2's data (`/articles/orka-planning.jpg`, `/articles/stellar-payments.jpg`, `/articles/ux-details.jpg`).

- [x] **Step 1: Download candidate photos**

Run (replace IDs with chosen Unsplash photo URLs; ~1200px wide JPEG, `?w=1200&q=80&fm=jpg` params):

```bash
mkdir -p public/articles
curl -sL "https://images.unsplash.com/photo-<id1>?w=1200&q=80&fm=jpg" -o public/articles/orka-planning.jpg
curl -sL "https://images.unsplash.com/photo-<id2>?w=1200&q=80&fm=jpg" -o public/articles/stellar-payments.jpg
curl -sL "https://images.unsplash.com/photo-<id3>?w=1200&q=80&fm=jpg" -o public/articles/ux-details.jpg
```

Subjects required by spec: (1) warm desk/notebook product-planning scene, (2) hands-on payments/mobile or focused engineering scene with warm light, (3) design sketches/sticky-notes/UX detail scene. Warm, editorial, no AI-generated images, no blue tech-stock clichés.

- [x] **Step 2: Visually verify each photo**

Use the `read` tool on each of the three files. Expected: image renders; subject matches its card; warm/editorial tone. If any fails, replace that candidate (search `websearch` for other Unsplash photo IDs) and re-run Steps 1–2 for it.

- [x] **Step 3: Commit**

```bash
git add public/articles/orka-planning.jpg public/articles/stellar-payments.jpg public/articles/ux-details.jpg
git commit -m "add editorial photos for writing section"
```

---

### Task 2: Article data module

**Files:**
- Create: `src/app/constants/articles.ts`
- Modify: `src/app/constants/data.ts` (one line, next to the existing `export { PROJECTS } from "./projects";`)

**Interfaces:**
- Produces (consumed by Tasks 3–4):

```ts
export interface Article {
  category: string;      // uppercase label, e.g. "PRODUCT BUILDING"
  title: string;
  description: string;
  date: string;          // display, e.g. "Dec 2026"
  isoDate: string;       // for <time dateTime>, e.g. "2026-12"
  href: string;
  image: string;         // public path, e.g. "/articles/orka-planning.jpg"
  alt: string;
}
export const ARTICLES: Article[];
```

- Modify line in `data.ts`: `export { ARTICLES, type Article } from "./articles";`

- [x] **Step 1: Create `articles.ts` with `Article` interface and `ARTICLES` array**

Three entries, values verbatim from the spec:

| # | category | title | description | date | isoDate | image | href |
|---|----------|-------|-------------|------|---------|-------|------|
| 1 | `PRODUCT BUILDING` | `Building Orka beyond the idea` | `What it takes to turn a useful concept into a product people can actually use.` | `Dec 2026` | `2026-12` | `/articles/orka-planning.jpg` | `https://dev.to/janvibuilds` |
| 2 | `WEB3 / ENGINEERING` | `What shipping on Stellar taught me` | `Lessons from building payment flows, smart contracts and real product infrastructure.` | `Nov 2026` | `2026-11` | `/articles/stellar-payments.jpg` | `https://dev.to/janvibuilds` |
| 3 | `DESIGN & UX` | `The details that make a product feel right` | `A few thoughts on the small decisions that shape a better user experience.` | `Oct 2026` | `2026-10` | `/articles/ux-details.jpg` | `https://dev.to/janvibuilds` |

`alt` values: write descriptive alt text matching the actual photos chosen in Task 1 (e.g. `Notebook and pen on a warm-lit desk during a product planning session`). File header comment: `// Writing / Notes section articles — edit copy and hrefs here.`

- [x] **Step 2: Add re-export to `data.ts`**

One line directly under `export { PROJECTS } from "./projects";`:
`export { ARTICLES, type Article } from "./articles";`

- [x] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: exit 0, no errors mentioning `articles.ts`.

- [x] **Step 4: Commit**

```bash
git add src/app/constants/articles.ts src/app/constants/data.ts
git commit -m "add writing section article data"
```

---

### Task 3: `ArticleCard` component

**Files:**
- Create: `src/components/ui/article-card.tsx`

**Interfaces:**
- Consumes: `Article` type from Task 2.
- Produces: `export default function ArticleCard({ article }: ArticleCardProps)` where `interface ArticleCardProps { article: Article }` — rendered by Task 4. Server component (no `"use client"`), no props beyond `article`, no state.

- [x] **Step 1: Create the component**

Imports: `Image` from `next/image`, `ArrowRight` from `lucide-react`, `type Article` from `@/app/constants/data`.

Exact structure (spec-pinned class values; body of each element is `{article.*}`):

```tsx
<article className="group relative flex flex-col h-full rounded-[var(--radius)] border border-border bg-muted/40 transition-colors duration-300 hover:border-border-hover focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-link">
  <div className="relative aspect-[16/10] overflow-hidden bg-muted">
    <Image src={article.image} alt={article.alt} fill
      sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none" />
    <span className="absolute top-3 left-3 rounded-[var(--radius)] border border-border bg-background/80 px-2 py-1 text-[10px] font-medium uppercase tracking-widest text-foreground backdrop-blur-sm">
      {article.category}
    </span>
  </div>
  <div className="flex flex-1 flex-col gap-1.5 p-4">
    <h3 className="text-base font-medium leading-snug">{article.title}</h3>
    <p className="text-sm text-muted-foreground">{article.description}</p>
  </div>
  <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-border px-4 py-3">
    <a href={article.href} target="_blank" rel="noopener noreferrer"
      className="link flex items-center gap-1.5 text-sm after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
      Read article
      <ArrowRight aria-hidden="true" className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
    </a>
    <time dateTime={article.isoDate} className="text-xs text-muted-foreground">{article.date}</time>
  </div>
</article>
```

Notes: the `after:absolute after:inset-0` overlay makes the whole `<article>` (which is `relative`) clickable; `<time>` wraps the display date. Do not add shadows, gradients, or extra wrappers.

- [x] **Step 2: Type-check + lint**

Run: `npx tsc --noEmit && npm run lint`
Expected: exit 0.

- [x] **Step 3: Commit**

```bash
git add src/components/ui/article-card.tsx
git commit -m "add reusable article card component"
```

---

### Task 4: `Writing` section + wire into `page.tsx`

**Files:**
- Create: `src/components/sections/writing.tsx`
- Modify: `src/app/page.tsx` (import line + one entry in the `sections` array)

**Interfaces:**
- Consumes: `ARTICLES` (Task 2), `ArticleCard` (Task 3).
- Produces: `<section id="writing">` rendered between `#projects` and `#skills` on `/`.

- [x] **Step 1: Create `writing.tsx`**

Server component, default export `Writing`, matching the house style of `skills.tsx`/`testimonials.tsx`:

```tsx
<section id="writing">
  <div className="flex flex-col gap-1 border-b border-dashed border-border px-4 py-3">
    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">WRITING / NOTES</p>
    <h2 className="text-2xl font-semibold">{"Things I'm building and figuring out."}</h2>
    <p className="text-sm text-muted-foreground">Notes on products, engineering, Web3 and the details in between.</p>
  </div>
  <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 lg:grid-cols-3">
    {ARTICLES.map((article) => (
      <ArticleCard key={article.title} article={article} />
    ))}
  </div>
</section>
```

Copy must be `{""}` expressions exactly as above (apostrophe in `I'm` — see Review Focus 1).

- [x] **Step 2: Insert into `page.tsx`**

Add import: `import Writing from "@/components/sections/writing";`
Add `<Writing key="writing" />,` in the `sections` array immediately after `<Projects key="projects" limit={["Orka", "VibeCode", "Predicare"]} />,` and before `<Skills key="skills" />`. Nothing else in the file changes.

- [x] **Step 3: Verify render on dev server**

Run: `npm run dev -- -p 3001` (background), then:

```bash
curl -s http://localhost:3001/ > "$TEMP/opencode/home.html"   # TEMP is set on Windows
grep -c 'id="writing"' "$TEMP/opencode/home.html"        # expected: 1 (line count; id is unique)
grep -o '<article' "$TEMP/opencode/home.html" | wc -l    # expected: 3
grep -o 'Things I.m building and figuring out.' "$TEMP/opencode/home.html" | wc -l   # expected: 1
```

Also confirm DOM order: `grep -oE 'id="(projects|writing|skills)"' "$TEMP/opencode/home.html"` output order = projects, writing, skills.

- [x] **Step 4: Type-check + lint**

Run: `npx tsc --noEmit && npm run lint`
Expected: exit 0.

- [x] **Step 5: Commit**

```bash
git add src/components/sections/writing.tsx src/app/page.tsx
git commit -m "add writing section below featured projects"
```

---

### Task 5: Full verification (breakpoints, interactions, themes, build)

**Files:**
- Create: `.verify-writing.mjs` (repo root, untracked — same convention as the user's `.verify-filter.mjs`)

**Interfaces:**
- Consumes: running dev server on port 3001 (from Task 4 Step 3) and Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`.

- [x] **Step 1: Write `.verify-writing.mjs`**

Copy the launch/error-collection skeleton from `.verify-filter.mjs` (puppeteer-core, `headless: true`, URL `http://localhost:3001/`). Checks — print `PASS/FAIL` per check, exit non-zero on any FAIL, plus screenshot each breakpoint to `C:\Users\ASUS\AppData\Local\Temp\opencode\writing-{desktop,tablet,mobile}.png` and `writing-dark.png`:

1. **Order:** `#writing` exists; `#projects` precedes it, it precedes `#skills`.
2. **Content:** exactly 3 `article` elements; heading text `Things I'm building and figuring out.` present; eyebrow `WRITING / NOTES` present; each card has `time[datetime]`, `a[href="https://dev.to/janvibuilds"][target="_blank"]`, and an `img` with `naturalWidth > 0`.
3. **Breakpoints:** at 1280×900 → 3 distinct card left-offsets; at 768×900 → 2; at 375×800 → 1.
4. **Equal heights:** at 1280, all three card `offsetHeight` values equal.
5. **Hover:** `page.hover` card 1 → card border-color differs from its pre-hover value (green `--border-hover`), image computed `transform` contains `scale(1.05)`-equivalent (matrix ≠ none), arrow `transform` ≠ `none`; all transitions are mid-flight smooth (check after 400ms).
6. **Whole-card click:** `elementFromPoint` at card center **and** at 4 points inset ~8px from each corner → `.closest('a')` is the card's link.
7. **Focus:** `link.focus()` → card (`article`) computed `outline-width` = `2px`, `outline-style` ≠ `none`.
8. **Themes:** with `.dark` off → card border ≠ page background; with `.dark` on → same assertion; chip readable both times.
9. **Errors:** no console errors, page errors, or failed requests.

- [x] **Step 2: Run the script**

Run: `node .verify-writing.mjs` (dev server still running on 3001)
Expected: every check `PASS`, exit code 0. Fix any failure in the new files only, re-run.

- [x] **Step 3: Eyeball the screenshots**

Use the `read` tool on the four PNGs. Expected: section sits between projects and skills; cards look native (dashed borders, Bricolage type, token colors); photos warm/editorial; no layout glitches at any breakpoint or theme. Swap any photo that reads as generic/AI by repeating Task 1 for that image.

- [x] **Step 4: Production build + repo hygiene**

Run: `npm run build`
Expected: build succeeds.

Run: `git status --short`
Expected: modified = only the user's pre-existing `src/app/globals.css`, `src/components/sections/janvi-wordmark.tsx`; untracked = only the user's pre-existing `.verify-filter.mjs`, screenshot, and this plan/spec docs (plus `.verify-writing.mjs`). **No other section file touched.**

- [ ] **Step 5: Stop the dev server and finish**

Stop the background dev process. No commit (verification artifacts are untracked by convention).
