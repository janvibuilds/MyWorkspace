# Codebase Structure

**Analysis Date:** 2026-12-06

Project: `neo-portfolio` — a single-developer portfolio site built with Next.js 16 App Router. Source root is `src/` (path alias `@/*` → `./src/*` per `tsconfig.json`).

## Directory Layout

```text
MyWorkspace/
├── src/
│   ├── app/                    # Next.js App Router (routes, layout, SEO, constants)
│   │   ├── layout.tsx          # Root layout: fonts, ThemeProvider, Analytics, JSON-LD
│   │   ├── page.tsx            # Home route "/" — ordered section list
│   │   ├── globals.css         # Tailwind v4 theme + CSS variables (light/dark)
│   │   ├── resume/page.tsx     # Route "/resume"
│   │   ├── gallery/page.tsx    # Route "/gallery"
│   │   ├── projects/
│   │   │   ├── page.tsx        # Route "/projects" (index)
│   │   │   └── [slug]/page.tsx # Route "/projects/:slug" (detail + back-button.tsx)
│   │   ├── constants/          # Hardcoded site data (data.ts, projects.ts, gallery.ts)
│   │   ├── sitemap.ts          # /sitemap.xml generation
│   │   ├── robots.ts           # /robots.txt generation
│   │   ├── favicon.ico
│   │   └── opengraph-image.png # OG/social share image
│   ├── components/
│   │   ├── sections/           # Page sections rendered by app/page.tsx
│   │   ├── hero/               # Hero/kinetic landing components
│   │   └── ui/                 # Reusable widgets & interactive chrome
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Small pure utilities
├── public/                     # Static assets served at site root
├── docs/                       # Design specs & implementation plans
├── next.config.ts              # Next.js config (image allowlist, Turbopack root)
├── tsconfig.json               # TS config, strict, alias @/* → ./src/*
├── eslint.config.mjs           # ESLint 9 flat config (next/core-web-vitals, next/typescript)
├── .prettierrc                 # Prettier options (double quotes, semi, 2 spaces, es5 commas)
├── postcss.config.mjs          # @tailwindcss/postcss plugin
├── package.json                # Scripts + deps
├── package-lock.json           # npm lockfile
└── README.md                   # Project docs (content-editing table, run/deploy)
```

## Directory Purposes

**`src/app/` — Routes & app shell:**
- Purpose: Next.js App Router file-system routing, root layout, metadata, SEO endpoints
- Contains: route `page.tsx` files, `layout.tsx`, `globals.css`, metadata files (`sitemap.ts`, `robots.ts`), favicon/OG image
- Key files: `src/app/layout.tsx` (fonts via `next/font/google` — Bricolage Grotesque + Syne; `ThemeProvider` from next-themes; `<Analytics />`; JSON-LD structured data; global wrappers `GridPattern`, `CustomCursor`, `CommandPalette`, `ScrollToTop`, `SmoothScroll`), `src/app/page.tsx` (renders an ordered `sections` array with `SectionSeparator` between each), `src/app/globals.css` (Tailwind v4 `@import "tailwindcss"`, `@theme` tokens, `:root` / `.dark` CSS variables, Lenis scroll rules)

**`src/app/constants/` — Content data (not a route folder):**
- Purpose: single source of truth for all site content; README instructs editing these first
- Key files:
  - `src/app/constants/data.ts` — `ABOUT_ME`, `USER_NAMES`, `SOCIAL_LINKS`, `SKILLS`, `EXPERIENCE`, `EDUCATION`, `TESTIMONIALS`, `BASE_URL`, `CONTACT_FORM_ENDPOINT` (Web3Forms), `WEB3FORMS_ACCESS_KEY`
  - `src/app/constants/projects.ts` — `PROJECTS` array powering `/projects` and `/projects/[slug]`
  - `src/app/constants/gallery.ts` — gallery items powering `/gallery`

**`src/app` routes:**
- `/` → `src/app/page.tsx` — composes Navbar, Hero, Banner, Profile, AboutMe, Experience, Education, Projects, Skills, GitHubContributions, HolopinBoard, Testimonials, Currently, Contact, Footer
- `/resume` → `src/app/resume/page.tsx`
- `/gallery` → `src/app/gallery/page.tsx`
- `/projects` → `src/app/projects/page.tsx`
- `/projects/[slug]` → `src/app/projects/[slug]/page.tsx` (+ colocated `back-button.tsx`)

**`src/components/sections/` — Full page sections:**
- Purpose: one component per vertical section of the home page (also reused by other routes)
- Contains: `navbar.tsx`, `hero` lives in `src/components/hero/`, `banner.tsx`, `profile.tsx`, `about-me.tsx`, `experience.tsx`, `education.tsx`, `projects.tsx`, `skills.tsx`, `github-contributions.tsx`, `holopin-board.tsx`, `testimonials.tsx`, `currently.tsx`, `contact.tsx`, `gallery.tsx`, `footer.tsx`

**`src/components/hero/` — Landing hero:**
- `hero.tsx` (section entry), `kinetic-name.tsx` (animated "JANVI" wordmark, uses Syne 800), `liquid-filter.tsx` (SVG filter effect)

**`src/components/ui/` — Reusable/interactive components:**
- Purpose: cross-cutting UI widgets and global chrome mounted from `layout.tsx`
- Key files: `command-palette.tsx`, `custom-cursor.tsx`, `smooth-scroll.tsx` (Lenis), `scroll-to-top.tsx`, `grid-pattern.tsx`, `theme-toggle.tsx`, `section-separator.tsx`, `cal-meeting.tsx` (Cal.com embed), `gallery-lightbox.tsx`, `gallery-item.tsx`, `category-filter.tsx`, `collapsible-grid.tsx`, `image-marquee.tsx`, `image-tooltip.tsx`

**`src/hooks/` — Custom React hooks:**
- `src/hooks/use-canvasCursor.tsx` — canvas-based cursor hook (used by `custom-cursor.tsx`)

**`src/lib/` — Pure utilities:**
- `src/lib/utils.ts` — `generateSlug()` helper (name → URL slug)

**`public/` — Static assets:**
- Purpose: files served at site root (`/`), referenced by metadata and constants
- Contains: `placeholder-avatar.png`, `placeholder-image.png`, `placeholder-logo.png`, `janvi.jpg.jpeg`, `JANVI.pdf` (resume), project screenshots (`OrkaDashboard.png`, `OrkaDashboard (1).png`, `Screenshot 2026-08-08 195416.png`)

**`docs/` — Planning documents:**
- `docs/superpowers/specs/2026-08-10-gallery-page-design.md` — design spec for gallery page
- `docs/superpowers/plans/2026-08-10-gallery-page.md` — implementation plan

**Root config files:**
- `next.config.ts` — `poweredByHeader: false`, `turbopack.root`, `images.remotePatterns` allowlist (skillicons.dev, hits.sh, risein.com, sen4a-recruiters.com, picsum.photos), `dangerouslyAllowSVG: true`
- `tsconfig.json` — strict mode, `moduleResolution: "bundler"`, `paths: {"@/*": ["./src/*"]}`
- `eslint.config.mjs`, `.prettierrc`, `postcss.config.mjs`, `package.json`
- `.next/`, `node_modules/`, `tsconfig.tsbuildinfo` — generated (not source)

## Naming Conventions

**Files:**
- Component files: kebab-case `.tsx` — `gallery-lightbox.tsx`, `github-contributions.tsx`, `use-canvasCursor.tsx`
- Route files: reserved Next.js names — `page.tsx`, `layout.tsx`, `sitemap.ts`, `robots.ts`
- Data files: lowercase nouns — `data.ts`, `projects.ts`, `gallery.ts`

**Directories:**
- Kebab-case plural nouns for component groups — `sections/`, `constants/`
- Dynamic route segments use bracket syntax — `projects/[slug]/`

**Exports:**
- Default exports for components/routes; named exports for constants and helpers (`export const ABOUT_ME`, `export const generateSlug`)

**Imports:**
- Cross-folder imports use the `@/` alias — e.g. `import Hero from "@/components/hero/hero"` in `src/app/page.tsx`
- Same-folder imports use relative paths — `import "./globals.css"` and `import "./constants/data"` in `src/app/layout.tsx`

## Where to Add New Code

**New page section (home page):**
- Component: `src/components/sections/<section-name>.tsx`
- Register: add to the `sections` array in `src/app/page.tsx` (order = visual order; a `SectionSeparator` is auto-inserted after each)
- Content: add data to `src/app/constants/data.ts` (or a new `src/app/constants/<name>.ts`)

**New route:**
- Create `src/app/<route>/page.tsx` (add `layout.tsx` only if the route needs its own layout)
- Dynamic detail pages: `src/app/<route>/[slug]/page.tsx`

**New reusable widget / interactive chrome:**
- `src/components/ui/<name>.tsx`
- If global (mounted on every page), wire it into `src/app/layout.tsx` inside `ThemeProvider`

**New hook:**
- `src/hooks/use-<name>.tsx`

**New pure helper:**
- `src/lib/<name>.ts` (existing pattern: `src/lib/utils.ts`)

**New static asset:**
- `public/<file>` — reference as `/file` from constants or JSX; large/remote images go through `next/image` and must be allowlisted in `next.config.ts` `images.remotePatterns` if remote

**Styling:**
- Utility classes inline (Tailwind v4); global tokens/CSS variables in `src/app/globals.css`. Add new theme colors inside the `@theme` block there (there is no `tailwind.config.*` file)

**Standalone API endpoints (if ever needed):**
- None exist today; would go in `src/app/api/<name>/route.ts` — no current precedent to follow

## Special Directories

**`.next/`:**
- Purpose: Next.js build output
- Generated: Yes — Committed: No

**`node_modules/`:**
- Purpose: installed dependencies (npm)
- Generated: Yes — Committed: No

**`.planning/`:**
- Purpose: GSD planning artifacts (this document set)
- Generated: Yes (by tooling) — Committed: per project convention

**`.superpowers/`, `.qodo/`:**
- Purpose: tool-specific session/state data
- Generated: Yes — Committed: No (see `.gitignore`)

**`docs/`:**
- Purpose: authored specs and plans (`docs/superpowers/...`)
- Generated: No — Committed: Yes

---

*Structure analysis: 2026-12-06*
