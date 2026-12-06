# Technology Stack

**Analysis Date:** 2026-12-06

## Languages

**Primary:**
- TypeScript `^5` — all application code (`src/**/*.ts`, `src/**/*.tsx`); `strict: true` in `tsconfig.json`
- CSS (Tailwind v4 syntax + custom properties) — styling in `src/app/globals.css`

**Secondary:**
- JavaScript (ESM) — config files only: `eslint.config.mjs`, `postcss.config.mjs`

## Runtime

**Environment:**
- Node.js — not pinned (no `.nvmrc` / `.node-version`); `@types/node: ^20` in `package.json` implies Node 20+
- Next.js runs with Turbopack in dev (`"dev": "next dev --turbopack"`, `package.json`)

**Package Manager:**
- npm — `package-lock.json` present (no `pnpm-lock.yaml` / `yarn.lock` / `bun.lockb`)
- Lockfile: present

## Frameworks

**Core:**
- Next.js `^16.1.6` — App Router framework; app dir at `src/app/` (evidence: `next.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`)
- React `^19.2.1` / React DOM `^19.2.1` — UI library

**Styling:**
- Tailwind CSS `^4` — via `@tailwindcss/postcss` in `postcss.config.mjs`; imported with `@import "tailwindcss"` and configured through `@theme` in `src/app/globals.css` (Tailwind v4 CSS-first config, no `tailwind.config.*` file)
- next-themes `^0.4.6` — dark/light theming (`ThemeProvider` in `src/app/layout.tsx`, `@variant dark` in `src/app/globals.css`)

**Linting / Formatting:**
- ESLint `^9` (flat config) — `eslint.config.mjs` extends `next/core-web-vitals` + `next/typescript` via `FlatCompat`
- Prettier `^3.6.2` — `.prettierrc` (double quotes, semicolons, 2-space tabs, `trailingComma: "es5"`)

**Build/Dev:**
- Turbopack — dev server bundler (`next.config.ts` → `turbopack.root`; `npm run dev`)
- `next build` — production build (standard Next.js compiler + TypeScript)
- `puppeteer-core ^26.0.0` and `baseline-browser-mapping ^2.10.0` — dev-only tooling deps (no custom scripts referencing them detected in `package.json`)

## Key Dependencies

**Critical:**
- `next ^16.1.6` — framework, routing, SEO metadata, image optimization
- `react ^19.2.1` — component model
- `tailwindcss ^4` — utility-class styling
- `typescript ^5` — type safety

**UI / Animation:**
- `motion ^14.14.0` — animations (Framer Motion successor package)
- `lenis ^1.3.23` — smooth scrolling (integrated in `src/components/ui/smooth-scroll.tsx` + Lenis rules in `src/app/globals.css`)
- `lucide-react ^0.536.0`, `react-icons ^5.5.0` — icon sets
- `next-themes ^0.4.6` — theme switching

**Integrations:**
- `@calcom/embed-react ^1.5.3` — meeting scheduling embed (`src/components/ui/cal-meeting.tsx`)
- `@vercel/analytics ^1.5.0` — page analytics (`<Analytics />` in `src/app/layout.tsx`)
- `react-github-calendar ^4.5.9` — GitHub contribution graph (`src/components/sections/github-contributions.tsx`)

**Type Overrides (package.json `overrides`):**
- `@types/react` / `@types/react-dom` pinned to `19.2.2`; `postcss` pinned `^8.5.10`

## Configuration

**Environment:**
- No `.env*` files present; README states "No environment variables or API keys required" (`README.md`)
- Contact form uses a hardcoded public endpoint constant: `CONTACT_FORM_ENDPOINT = "https://api.web3forms.com/submit"` in `src/app/constants/data.ts` (plus a `WEB3FORMS_ACCESS_KEY` import consumed by `src/components/sections/contact.tsx`)
- Image allowlist in `next.config.ts`: `skillicons.dev`, `hits.sh`, `www.risein.com`, `www.sen4a-recruiters.com`, `picsum.photos` (with `dangerouslyAllowSVG: true`); `poweredByHeader: false`

**Build:**
- `next.config.ts` — Next config (Turbopack root, image remotePatterns)
- `tsconfig.json` — strict TS, `moduleResolution: "bundler"`, path alias `@/*` → `./src/*`
- `eslint.config.mjs` — ESLint 9 flat config
- `.prettierrc` — Prettier options
- `postcss.config.mjs` — Tailwind v4 PostCSS plugin

## Commands

```bash
npm run dev      # Next dev server with Turbopack (http://localhost:3000)
npm run build    # Production build (next build)
npm run start    # Serve production build (next start)
npm run lint     # ESLint via next lint
npm run format   # Prettier --write on src/**/*.{ts,tsx,css} and root *.{ts,tsx}
```
(All defined in `package.json` `scripts`.)

## Backend / API Layer

**None — this is a fully static/client-side site.**
- No route handlers: no `src/app/api/**` or `route.ts` files detected
- No server actions: no `"use server"` directives in `src/`
- No database or ORM dependencies in `package.json`
- External calls happen client-side via `fetch`:
  - `https://github-contributions-api.jogruber.de/v4/janvibuilds?y=last` and `https://api.github.com/users/janvibuilds/events/public?per_page=15` in `src/components/sections/github-contributions.tsx`
  - Web3Forms submit endpoint in `src/components/sections/contact.tsx`
- SEO metadata endpoints generated as static files: `src/app/sitemap.ts`, `src/app/robots.ts`
- Data is hardcoded in constants files: `src/app/constants/data.ts`, `src/app/constants/projects.ts`, `src/app/constants/gallery.ts`

## Platform Requirements

**Development:**
- Node 20+ (inferred), npm, Windows/macOS/Linux (repo currently on win32)

**Production:**
- Vercel recommended (`README.md` deploy section); any Next.js-compatible host works (`npm run build` + `npm run start`)

---

*Stack analysis: 2026-12-06*
