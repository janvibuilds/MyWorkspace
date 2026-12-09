# Design: Work-experience + education content from LinkedIn screenshot

**Date:** 2026-12-09 · **Size:** small change (data-only, two arrays) · **Source:** user's LinkedIn screenshot (`Image 1` in chat)

## Intent

Bring the `#experience` and `#education` sections in line with the user's LinkedIn: add the three missing roles (Ceeras excluded by explicit instruction), sync two existing dates to the image, and add 12th/10th schooling rows. Design/ components stay exactly as they are — "as per existing portfolio design."

## What changes

**Only `src/components/sections/../app/constants/data.ts`** (the `EXPERIENCE` and `EDUCATION` arrays). Components, layout, styles, other sections: untouched.

### EXPERIENCE — final array order (image order: current roles first, then past newest-first)

| # | Company | Role | Period | Location | Status |
|---|---------|------|--------|----------|--------|
| 1 | RiseIn | Stellar Journey to Mastery & Midnight Program | **Jan 2026 - Present** (synced from Feb 2026) | Remote, Global | date synced, rest kept |
| 2 | Contra | Freelance Developer | Apr 2023 - Present | Remote | **new** |
| 3 | Sen4a Recruiters | Backend Engineer Intern | **Mar 2025 - Jun 2025** (synced from Sep 2025) | Remote / Tokyo, Japan | date synced, rest kept |
| 4 | Edunet Foundation | Cyber Security Intern | Jan 2025 - Feb 2025 | Remote / India | **new** |
| 5 | Asterics Compute | Software Developer Intern | Nov 2024 - Jan 2025 | Remote / Bhubaneswar Odisha, India (user-corrected) | **new** |

- Ceeras: **excluded** (user instruction).
- New rows need `description` + `skills` (component renders them): **drafted by me, placeholders the user edits after** — kept deliberately generic (no invented metrics/claims): Contra = client-facing full-stack/Web3 contract work; Edunet = security coursework/auditing fundamentals; Asterics = product feature development.
- **Logos: none for the three new rows** (my call — see Approaches). Component already renders the logo block conditionally.

### EDUCATION — appended below the B.Tech row

| degree | institution | period | score |
|--------|-------------|--------|-------|
| Class 12th (PCM) | Presidency Public School | 2022 | 92% PCM |
| Class 10th | Presidency Public School | 2020 | 91% |

- Renders as `Score: 92% PCM` / `Score: 91%` via the existing `Score: {score}` line.
- Years **2022 / 2020** are my inference (B.Tech starts Nov 2022) — flagged to the user for correction.
- `institutionLink`: **user-supplied during implementation** — `https://www.presidencyschool.co.in/` on both school rows (supersedes the initial no-link call; renders the real URL instead of the `href="#"` fallback).
- `location` (Asterics): **user-corrected during implementation** — `Remote / Bhubaneswar Odisha, India` supersedes the Arunachal value drafted from the screenshot (landed in `20fcf75`; independently matches LinkedIn's company location).
- Logos + company links on the three new rows: **user-requested during implementation** — supersedes decision #1 below. `companyLink` set to the real company URLs; logos stored in `public/logos/` (`contra.png` from the supplied share-link, `edunet.png` from the supplied share-link, `asterics.png` from the pasted image, square-padded), `logo` values `/logos/contra.png`, `/logos/edunet.png`, `/logos/asterics.png`. Sen4a's existing logo asset (`Screenshot 2026-08-08 195416.png`) was missing from the working tree and restored from git history (`ce23237`).

## Approaches considered

| # | Decision | Options | Choice |
|---|----------|---------|--------|
| 1 | Logos for new rows | **(a)** none — data-only diff, no broken-image risk · (b) add `next.config.ts` remotePatterns for contra.com/edunetfoundation.org favicons | **(a)** — favicons at 48px may 404/hotlink-block (LinkedIn itself shows a broken logo for Asterics), and (b) widens the diff to a config file; user can opt in later |
| 2 | Descriptions/skills | (a) I draft placeholders · (b) user writes them first | **(a)** — user said "do same as the image"; image has no descriptions, so drafts unblock the build and they edit after |
| 3 | Date conflicts | sync to image · keep portfolio dates | **sync to image** — user's explicit answer |

## Constraints

- Follow existing data shapes exactly (`role, company, companyLink, logo?, period, location, description, skills` / `degree, institution, institutionLink?, period, score`).
- No other section modified; no new dependencies; no `globals.css`, no screenshots staged.
- Gates: `npx tsc --noEmit`, `npm run build`, new `.verify-exp.mjs` (untracked, puppeteer, same pattern as `.verify-github.mjs`).

## Verification

New untracked `.verify-exp.mjs` against the user's dev server (RED before the data edit, GREEN after):

1. `#experience` renders **5 rows** with companies in exact order `[RiseIn, Contra, Sen4a, Edunet Foundation, Asterics Compute]`.
2. Periods match the table (incl. both synced dates); **no "Ceeras"** anywhere in the section.
3. Every row has a non-empty description and ≥1 skill badge; company links render for the two that have URLs.
4. `#education` renders **3 entries** with scores `8.5 CGPA`, `92% PCM`, `91%` in that order; no `#`-link click target crashes (link exists).
5. Section order in `page.tsx` unchanged; zero console errors; no page overflow at 375/1280.

Screenshots of `#experience` + `#education` eyeballed against the existing design language.
