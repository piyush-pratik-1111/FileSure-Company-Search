# PLAN.md — FileSure Company Search

Two-day execution plan organized sequentially with four mandatory human-review checkpoints.

## Status Summary

| Phase   | Scope                                     | Status                    | Checkpoint                  |
| ------- | ----------------------------------------- | ------------------------- | --------------------------- |
| Phase 0 | Dataset inspection and planning           | Completed                 | —                           |
| Phase 1 | Project foundation & data pipeline        | Completed (approved)      | **Checkpoint 1 (approved)** |
| Phase 2 | Hybrid search engine & benchmark          | Completed (approved)      | **Checkpoint 2 (approved)** |
| Phase 3 | Responsive frontend UI & URL sync         | Completed (approved)      | —                           |
| Phase 4 | Edge cases, accessibility & mobile polish | Completed (approved)      | **Checkpoint 3 (approved)** |
| Phase 5 | QA, Playwright E2E, perf & lint           | Completed                 | —                           |
| Phase 6 | Documentation, screenshots & deployment   | Completed & live-verified | **Final Checkpoint (PASS)** |

---

## Phase 0 — Dataset Inspection and Planning (Done)

- [x] Inspect workspace and toolchain (`node v24.15.0`, `npm 12.0.2`, `git 2.49.0`).
- [x] Preserve original `companies.csv` (61,117 bytes, SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`) in `data/companies.csv`.
- [x] Analyze schema, distributions, duplicates, punctuation, suffixes, CIN structure, and edge cases.
- [x] Create `AGENTS.md`, `PLAN.md`, `docs/DATASET.md`, `docs/DECISIONS.md`, and `docs/AI_STEERING.md`.

## Phase 1 — Project Foundation (Completed — Checkpoint 1)

- [x] Initialize Git repository and baseline tooling (`package.json`, TypeScript strict, Vite, Tailwind CSS, ESLint, Prettier, Vitest).
- [x] Define shared domain types (`src/types/company.ts`).
- [x] Implement deterministic CSV preprocessing script (`scripts/prepare-data.ts`) using Papa Parse.
- [x] Generate `src/data/companies.json` and `src/data/dataset-meta.json`.
- [x] Write initial dataset integrity & preprocessing unit tests (`tests/unit/dataset.test.ts`).
- [x] Create minimal app shell (`src/App.tsx`, `src/main.tsx`, `src/styles/index.css`) verifying build & dev server.
- [x] Run `prepare:data`, `typecheck`, `lint`, `test:unit`, and `build`.
- [x] Commit Phase 0/1 milestones and stop for **Human Review Checkpoint 1**.

## Phase 2 — Search Engine Implementation (Completed — Checkpoint 2)

- [x] `src/lib/search/types.ts` — pure search types and `MAX_QUERY_LENGTH = 200`.
- [x] `src/lib/search/normalize.ts` — case, whitespace, Unicode, punctuation (`(India)`/`India`), legal suffix equivalences, CIN detection.
- [x] `src/lib/search/similarity.ts` — Damerau-Levenshtein edit distance & IDF-weighted token alignment.
- [x] `src/lib/search/filters.ts` — state/status dynamic filtering & graceful URL validation.
- [x] `src/lib/search/build-index.ts` — one-time Fuse.js + exact lookup maps + dynamic IDF builder.
- [x] `src/lib/search/rank.ts` — hybrid deterministic + fuzzy ranking & explainability metadata.
- [x] `src/lib/search/suggestions.ts` — conservative "did you mean" candidates.
- [x] `src/lib/search/index.ts` — clean public API (`createSearchEngine`, `searchCompanies`).
- [x] Unit tests (`tests/unit/search.test.ts` — 27 tests; 36 total unit tests passing).
- [x] Reproducible benchmark (`scripts/benchmark-search.ts`) with tuning & evaluation splits and `docs/SEARCH_QUALITY.md`.
- [x] Stop for **Human Review Checkpoint 2**.

## Phase 3 — User Interface Implementation (Completed)

- [x] FileSure-inspired clean design tokens (navy `#0f2744` / teal `#0f766e` accents, neutral surfaces, Inter font fallback).
- [x] Header, focused search hero, real example queries derived from dataset, Footer with fictional-dataset notice.
- [x] State & status filter controls (dynamic counts) + active filter chips + independent clear actions.
- [x] Result cards displaying name, CIN (with accessible copy action), state, status badge (text + icon), incorporation date, paid-up capital (`en-IN`), former name callout, and shared-name disambiguation cue.
- [x] Match explanation pills (exact / former name / approximate CIN warning) and safe React-node text highlighting (`HighlightText`).
- [x] Relevance & alphabetical sorting, accessible pagination (20 per page).
- [x] URL query parameter sync (`q`, `state`, `status`, `sort`) with `replaceState` on typing, `pushState` on explicit actions, and `popstate` back/forward support.

## Phase 4 — Edge Cases, Responsiveness & Accessibility (Completed — Checkpoint 3)

- [x] Initial welcome state with 3-method guide, Browse All 600, and real example queries.
- [x] Invalid punctuation-only query state (`isInvalidQuery`).
- [x] True no-results vs filtered-out no-results states with recovery actions.
- [x] Conservative clickable "Did you mean" suggestions + shorter-name tip.
- [x] Query length limit (200 chars) visibly clamped without silent HTML `maxLength` drop (works on typing, paste, and URL params).
- [x] Skip link, semantic landmarks, `aria-live="polite"` result announcements, icon+text status badges, `prefers-reduced-motion` support, responsive wrapping for 320px+.
- [x] Integration tests (`tests/integration/app.test.tsx` — 11 tests; 50 total tests passing).
- [x] Stop for **Human Review Checkpoint 3**.

## Phase 5 — Quality Assurance & Optimization (Completed)

- [x] Full unit (39) + integration (11) Vitest suites passing (50/50).
- [x] Playwright E2E suite (`tests/e2e/app.spec.ts`) passing on desktop + mobile (12/12).
- [x] Fixed Vitest config excluding `tests/e2e/**`.
- [x] Final benchmark run (`100.0%` Top-5, `0.0%` FP, avg `10.68 ms` / p95 `21.96 ms`).
- [x] TypeScript strict check, ESLint, production build, console error & 320px overflow checks passed.

## Phase 6 — Documentation & Deployment Prep (Completed — Checkpoint 4)

- [x] Complete `README.md`, `docs/ARCHITECTURE.md` (Mermaid), `docs/TEST_REPORT.md`, `docs/DEMO_SCRIPT.md`.
- [x] Capture 7 genuine screenshots in `screenshots/` via `npm run capture:screenshots`.
- [x] Prepare `vercel.json` (static SPA routing + security headers; zero secrets required).
- [x] Update `docs/AI_STEERING.md` truthfully.
- [x] Final release engineering: `@axe-core/playwright` (`18/18` passing, `0` violations), Lighthouse (`100` A11y / `100` Best Practices / `100` SEO), cross-filtered facet counts, lazy engine init, duplicate root CSV removed, `.gitignore` hardened.
- [x] Human acceptance testing completed manually on Brave browser (functionality, responsive `320px`–`1440px`, UI/UX, keyboard navigation, browser behaviour — zero issues reported).
- [x] Publish to GitHub (`https://github.com/piyush-pratik-1111/FileSure-Company-Search`) & deploy to Vercel (`https://file-sure-company-search-ebon.vercel.app/`).
- [x] Live production verification: HTTP `200`, `0` errors, all `14` functional flows, `6` viewports (`320`–`1440px`), `9/9` axe-core audits (`0` violations), Lighthouse Desktop median `100/100/100/100` & Mobile median `96/100/100/100`.
- [x] Stop for **Human Review Checkpoint 4**.

---

## Remaining Work / Open Questions

- None — application is live, verified, and submission-ready.
