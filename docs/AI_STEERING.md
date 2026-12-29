# AI Steering Log — FileSure Company Search

Truthful, chronological record of actual development instructions, AI-proposed decisions, human reviews, issues discovered, fixes, and verification evidence.

> Legend: **AI-proposed** decisions are engineering choices made by the assistant within assignment constraints. **Human-reviewed** / **Human-approved** status is recorded **only** after actual user review.

---

## Entry 1 — Phase 0 & Phase 1 (Initial Foundation)

- **Date and checkpoint:** 2026-12-28 — Preparing for **Checkpoint 1** (Architecture & Dataset Integrity)
- **User instruction:** Master Development Prompt specifying FileSure company search assignment, 2-day scope, tech stack, dataset integrity rules, hybrid search engine goals, UI/UX & accessibility expectations, testing/benchmarking requirements, and mandatory human-review checkpoints (Stop 1 after Phase 1).
- **Problem or objective:** Inspect the workspace, analyze the actual dataset without assuming its schema, establish persistent project instructions (`AGENTS.md`, `PLAN.md`, ADRs), scaffold React + TypeScript + Vite + Tailwind + testing toolchain, build deterministic CSV preprocessing, and verify the foundation.
- **AI-proposed solution:**
  - Discovered `companies.csv` already present in workspace root (61,117 bytes, SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`); preserved it intact and copied byte-for-byte to `data/companies.csv`.
  - Observed exact 7-column schema: `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`.
  - Identified critical domain findings before designing the search engine: 132 duplicate exact names, 90 `old_name` entries (35 using `Pvt Ltd`, 30 colliding with another company's current `name`), 20 names containing `(India)`, 0 duplicate CINs, 100% CIN state/year consistency.
  - Designed a minimal client-side architecture (ADR-001 to ADR-006) with build-time Papa Parse preprocessing (`scripts/prepare-data.ts`) and isolated search module planned for Phase 2.
- **Human feedback or decision:** _Pending — waiting for Human Review Checkpoint 1._
- **Changes implemented:**
  - Created `AGENTS.md`, `PLAN.md`, `docs/DATASET.md`, `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, and `docs/AI_STEERING.md`.
  - Copied `companies.csv` unchanged to `data/companies.csv` (verified identical SHA-256).
  - Scaffolded Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + ESLint + Prettier + Vitest + React Testing Library project (`package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`, `.gitignore`, `index.html`).
  - Added `src/types/company.ts`, `scripts/prepare-data.ts`, generated `src/data/companies.json` and `src/data/dataset-meta.json`, minimal foundation shell (`src/App.tsx`, `src/main.tsx`, `src/styles/index.css`), and `tests/unit/dataset.test.ts`.
- **Verification performed (automated):**
  - `npm run prepare:data`: 600 records processed, 90 with `old_name`, 132 duplicate current names, 4 duplicate former names, 30 `old_name` collisions with current names, 10 states, 4 statuses, 0 warnings.
  - `npm run typecheck`: exited 0.
  - `npm run lint`: exited 0.
  - `npm run test:unit`: 5/5 tests passed in `tests/unit/dataset.test.ts`.
  - `npm run build`: exited 0 (`dist/index.html` 0.64 kB, CSS 10.71 kB, JS 225.78 kB).
  - Issues encountered & resolved during Phase 1: initial inline `node -e` CSV inspection failed due to PowerShell quote escaping (replaced with clean scratch script); `npm install` on npm 12 emitted a warning that `esbuild` postinstall scripts were blocked by `allowScripts`, though `tsx`, `vitest`, and `vite build` all executed cleanly.
- **Actual outcome:** Phase 0 and Phase 1 complete with zero validation warnings, passing typecheck/lint/tests/build. Manual browser verification has not yet been performed.
- **Related Git commit:** `a1496b9`, `fcb197a`

---

## Entry 2 — Checkpoint 1 Architecture Audit & Hardening

- **Date and checkpoint:** 2026-12-28 — **Checkpoint 1 Review** (Architecture & Dataset Integrity)
- **User instruction:** "Act as a senior software architect. Audit the current implementation against the original assignment. Identify unnecessary complexity, incorrect assumptions, data integrity issues, ranking weaknesses and architectural risks. Fix justified issues without removing required functionality. Document the actual findings and decisions."
- **Problem or objective:** Critically review Phase 0/1 code, data assumptions, types, build pipeline, and Phase 2 ranking risks before starting search engine implementation.
- **AI-proposed solution (Audit Findings & Fixes):**
  1. **Node compatibility risk (`scripts/prepare-data.ts`):** `import.meta.filename` fails on Node < 20.11 → replaced with `fileURLToPath(import.meta.url)`.
  2. **Silent invalid date rollover (`scripts/prepare-data.ts`):** `Date.parse('2023-02-31')` returns a valid timestamp in V8 → replaced with UTC calendar round-trip check.
  3. **Capital integer validation gap (`scripts/prepare-data.ts`):** `Number()` allowed decimals/scientific notation → added `/^\d+$/` and `Number.isSafeInteger` checks.
  4. **CIN state-code consistency (`scripts/prepare-data.ts`):** Added warning-only check comparing CIN state code vs `state` column (never drops records).
  5. **OS-dependent sorting (`scripts/prepare-data.ts`):** Replaced `localeCompare` with deterministic code-unit comparison.
  6. **Undercounted `old_name` collisions (Major discovery!):** Raw case-insensitive comparison reported 30 collisions; normalizing `Pvt Ltd` → `Private Limited` and `(India)` → `India` revealed **53 total collisions (+23 hidden!)** and raised duplicate current-name groups from 132 → 138 (and former-name duplicate groups from 4 → 5). Verified `PTC` = 506, `PLC` = 94, and exact 25 brand stems × 12 sectors vocabulary. Added `normalizedDuplicateNameCount` and `oldNameMatchesCurrentNameNormalizedCount` to `DatasetMeta` and `docs/DATASET.md`.
  7. **Unused hardcoded status union (`src/types/company.ts`):** Removed unused `CompanyStatus` literal union to avoid contradicting dynamic filter derivation.
  8. **Build script mismatch (`package.json`):** Switched `tsc -b` to `tsc --noEmit` (no project references exist; `noEmit: true` is configured).
  9. **Documented non-blocking risks:** Single `tsconfig.json` shares DOM/Node globals (ADR-007 tradeoff); compact 43-token vocabulary creates high false-positive risk for naive Fuse.js scoring in Phase 2; root duplicate `companies.csv` remains untouched outside Git pending user preference.
- **Human feedback or decision:** Human requested the senior architect audit, reviewed Checkpoint 1 findings, and authorized continuation (`proceed`) to Phase 2.
- **Changes implemented:** Updated `src/types/company.ts`, `scripts/prepare-data.ts`, `package.json`, `tests/unit/dataset.test.ts` (expanded from 5 → 9 unit tests), `docs/DATASET.md`, `docs/DECISIONS.md` (added ADR-007), and regenerated `src/data/dataset-meta.json`.
- **Verification performed (automated):**
  - `npm run prepare:data`: 600 records processed, 90 with `old_name`, 132 exact / 138 normalized duplicate current names, 4 duplicate raw former names, 30 raw / 53 suffix-normalized `old_name` collisions, 0 validation warnings.
  - `npm run typecheck`: exited 0.
  - `npm run lint`: exited 0.
  - `npm run test:unit`: **9/9 tests passed** in `tests/unit/dataset.test.ts` (21ms).
  - `npm run build`: exited 0 (`dist/index.html` 0.64 kB, CSS 10.74 kB, JS 225.78 kB).
- **Actual outcome:** All justified Checkpoint 1 architecture and data integrity issues fixed without removing required functionality. Note: `companies.json` kept pretty-printed (zero production size penalty after Vite bundling, cleaner Git diffs).
- **Related Git commit:** `5aa60df`

---

## Entry 3 — Phase 2 Hybrid Search Engine & Benchmark

- **Date and checkpoint:** 2026-12-29 — Preparing for **Checkpoint 2** (Search Quality & Ranking)
- **User instruction:** `proceed` (authorized advancing past Checkpoint 1 into Phase 2).
- **Problem or objective:** Build an isolated, pure-TypeScript hybrid search engine (`src/lib/search/`) covering exact CIN, exact/normalized current & former names, legal suffix & `(India)` equivalence, typos/transpositions, IDF-based noise rejection over the 43-token vocabulary, filters, deterministic ranking, explainable metadata, unit tests, and reproducible benchmark.
- **AI-proposed solution:**
  - Implemented 8 focused modules under `src/lib/search/` (`types.ts`, `normalize.ts`, `similarity.ts`, `filters.ts`, `build-index.ts`, `rank.ts`, `suggestions.ts`, `index.ts`) with zero React/DOM/Node imports.
  - Used dynamic smooth IDF computed at index build time (no hardcoded brand/sector word lists) to prevent false positives on the compact 25×12 combinatorial vocabulary.
  - Ranked suffix-normalized current names (Tier 3) above exact/normalized former names (Tiers 4–5) so all 53 colliding `old_name` entries (including the 23 hidden `Pvt Ltd` collisions found in Checkpoint 1) behave consistently.
  - Never boosts `Active` companies above more relevant inactive companies; tie-breaks strictly by `company_number`.
  - Built reproducible Mulberry32-seeded benchmark (`scripts/benchmark-search.ts`) with separate tuning (`seed 20261228`) and evaluation (`seed 99117733`) splits.
- **Human feedback or decision:** _Pending — waiting for Human Review Checkpoint 2._
- **Issues discovered & fixed during Phase 2:**
  - Latency probe revealed a 200-char pasted query took **`432.64 ms`** because Fuse.js ran Bitap unconditionally even on very long strings and exact lookup hits.
  - Fixed by bounding Fuse.js execution to `4 <= fuseQuery.length <= 36`, `coreTokens.length <= 4`, and skipping Fuse.js when exact/normalized maps already hit.
  - Added 20 hard-negative benchmark queries (unknown real-world brands paired with known dataset sectors/suffixes, e.g. `"Infosys Chemicals Private Limited"`, `"Tata Logistics Pvt Ltd"`).
- **Verification performed (automated):**
  - `npm run typecheck`: exited 0.
  - `npm run lint`: exited 0.
  - `npm run test:unit`: **36/36 tests passed** (`dataset.test.ts`: 9, `search.test.ts`: 27; `search.test.ts` dropped `2,054 ms → 602 ms`).
  - `npm run benchmark`:
    - **Tuning (305 queries):** Top-1 `90.9%`, Top-5 `100.0%`, MRR `0.944`, FP `0.0%`, latency avg `16.92 ms` / p95 `36.34 ms` (down from `24.73 / 44.85 ms`).
    - **Eval (305 queries):** Top-1 `91.6%`, Top-5 `100.0%`, MRR `0.950`, FP `0.0%`, latency avg `16.55 ms` / p95 `33.65 ms` (down from `23.56 / 40.65 ms`).
    - **200-char paste probe:** `432.64 ms → 29.62 ms` (**14.6× faster**).
- **Actual outcome:** Phase 2 complete with 100.0% Top-5 retrieval and 0.0% false positives across all standard and hard negative queries.
- **Related Git commit:** `edaf111`, `f4f4abd`

---

## Entry 4 — Checkpoint 2 Information Retrieval Audit & Precision Fixes

- **Date and checkpoint:** 2026-12-29 — **Checkpoint 2 Review** (Search Quality & Ranking)
- **User instruction:** "Act as an information retrieval specialist. Evaluate the search engine against the actual dataset using unseen exact, ambiguous, misspelled, former-name and company-number queries. Identify false positives, false negatives and ranking failures. Improve the general ranking algorithm, not individual test cases. Rerun benchmarks and document measured before-and-after results."
- **Problem or objective:** Stress-test the Phase 2 engine with unseen adversarial queries (exhaustive 90 `old_name` audit, double typos, split/merged words, CIN edge cases, precision traps) and fix general algorithmic weaknesses.
- **AI-proposed solution (General IR Fixes):**
  1. **Tier 11 precision pruning (`src/lib/search/rank.ts`):** When full-query matches exist (tiers 1–10), prune noisy Tier 11 partial fallbacks that dropped a query term (e.g., `"bluepeak logstics"` `25 → 1`, `"jaldhara infa"` `24 → 4`, `"aarohan chmicals"` `19 → 1`, `"zephyrus packagin"` `24 → 1`).
  2. **Dynamic unknown-token IDF (`src/lib/search/similarity.ts`):** Replaced magic constant `4.0` (which sat between `manthan` `3.872` and `bluepeak` `4.140`) with `maxCorpusIdf + 0.5` so unknown words behave consistently across every brand (`"Bluepeak Trading Mumbai"` `3 → 0`, matching `"Manthan Logistics Delhi"` `0`).
  3. **Legal-stopword guard (`src/lib/search/rank.ts`, `src/lib/search/suggestions.ts`):** Stopped legal-suffix-only queries (`"Private Limited"`, `"Pvt Ltd"`) from suggesting dead-end `"Private"`.
  4. **Invalid punctuation-only query flag (`src/lib/search/types.ts`, `src/lib/search/index.ts`):** Added `isInvalidQuery: boolean` so `"@@@"` returns `0` results cleanly instead of triggering `browse` (600 records).
  5. Verified `"udayan traiding"` returned `0` legitimately because `Udayan Trading` does not exist in `data/companies.csv`.
- **Human feedback or decision:** Human requested the IR specialist audit, reviewed Checkpoint 2 results, and authorized continuation (`proceed`) to Phase 3 & Phase 4.
- **Changes implemented:** Updated `src/lib/search/{types,similarity,rank,suggestions,index}.ts`, `tests/unit/search.test.ts` (expanded 27 → 30 search tests; 39 total unit tests), and `docs/SEARCH_QUALITY.md`.
- **Verification performed (automated):**
  - `npm run typecheck`: exited 0.
  - `npm run lint`: exited 0.
  - `npm run test:unit`: **39/39 passed**.
  - `npm run benchmark`:
    - Tuning: Top-1 `90.9%`, Top-5 `100.0%`, MRR `0.944`, FP `0.0%`, latency avg `14.23 ms` / p95 `26.27 ms` (down from `16.92 / 36.34 ms`).
    - Eval: Top-1 `91.6%`, Top-5 `100.0%`, MRR `0.950`, FP `0.0%`, latency avg `15.59 ms` / p95 `31.64 ms` (down from `16.55 / 33.65 ms`).
  - Exhaustive 90 `old_name` audit: `0` missed, `0` buried below Top-5, `0` non-colliding outside top tier, `0` colliding beating current name, `0` missed after `Pvt Ltd` ↔ `Private Limited` swap.
- **Actual outcome:** Substantially tighter precision on multi-word typos, consistent unknown-word handling, zero dead-end suggestions, and faster benchmark latencies while maintaining `100.0%` Top-5 and `0.0%` FP rate.
- **Related Git commit:** `dab1e2e`

---

## Entry 5 — Phase 3 & Phase 4 UI, Filters, Edge Cases & Accessibility

- **Date and checkpoint:** 2026-12-29 — Preparing for **Checkpoint 3** (UI/UX & Edge Cases)
- **User instruction:** `proceed` (authorized advancing past Checkpoint 2 into Phases 3 and 4).
- **Problem or objective:** Build a calm, professional, FileSure-inspired responsive search interface connected to the Phase 2 hybrid search engine with URL sync, filters, disambiguated cards, safe highlighting, accessible edge states, and integration tests.
- **AI-proposed solution:**
  - Navy (`#0f2744`) + teal (`#0f766e`) corporate palette on `slate-50` surface, `Inter` fallback font, tabular numerals for CINs/dates/INR capital, zero fake badges or marketing bloat.
  - All 7 real CSV fields displayed directly on each card so identically named companies are immediately distinguishable; dynamic `Shared name · N entities` cue shown when duplicates appear in results.
  - Safe React text-node highlighting (`HighlightText.tsx`, zero `dangerouslySetInnerHTML`).
  - Omitted HTML `maxLength={200}` intentionally so pasting > 200 chars visibly triggers the truncation banner instead of silent browser cropping.
  - URL sync (`q`, `state`, `status`, `sort`) uses `replaceState` for debounced typing (~120ms) and `pushState` for explicit actions, plus `popstate` back/forward restoration.
  - Distinct states for Welcome, Invalid punctuation-only (`isInvalidQuery`), Filtered-out no-results (`unfilteredTotal > 0`), and True no-results with conservative clickable suggestions.
- **Human feedback or decision:** _Pending — waiting for Human Review Checkpoint 3._
- **Issues discovered & fixed during Phase 3/4:**
  - 3 integration test selector/mock failures on first run: `findByText` matched both the accessible `sr-only` `role="status"` live region and the visible `<h2>` heading (fixed to `findByRole('heading', ...)`), and `userEvent.setup()` overrode `navigator.clipboard` in jsdom (fixed by spying on `navigator.clipboard.writeText` after `userEvent.setup()`).
- **Verification performed (automated):**
  - `npm run typecheck`: exited 0.
  - `npm run lint`: exited 0.
  - `npm run test`: **50/50 tests passed** (`dataset.test.ts`: 9, `search.test.ts`: 30, `app.test.tsx`: 11).
  - `npm run build`: exited 0 (`dist/index.html` 0.64 kB, CSS 25.36 kB / gzip 6.09 kB, JS 436.33 kB / gzip 113.01 kB).
  - Note: Visual browser/Playwright responsive screenshot verification across 320–1440px is queued for Phase 5.
- **Actual outcome:** Complete responsive UI with all edge cases and 50 passing unit + integration tests.
- **Related Git commit:** `f964ad9`, `1aeffd0`

---

## Entry 6 — Checkpoint 3 Real-Browser Product Design Audit & Polish

- **Date and checkpoint:** 2026-12-29 — **Checkpoint 3 Review** (UI/UX & Edge Cases)
- **User instruction:** "Act as a senior product designer at FileSure. Open the running application in a real browser and inspect desktop and mobile screenshots. Evaluate typography, spacing, hierarchy, accessibility, first-time usability and all edge states. Fix actual visual and interaction issues. Avoid unnecessary redesigns and preserve working functionality."
- **Problem or objective:** Inspect the live production build (`http://localhost:4173/`) across desktop (`1440×900`) and mobile (`390×844`, `320×740`) viewports, test all core and edge states, and fix genuine visual/interaction issues.
- **Issues found in real browser inspection:**
  1. **320px header truncation:** `FileSure Company Search` truncated to `FileSure Com...` beside the `600 sample records` pill.
  2. **320px input clipping:** Reserved `pr-11` even when empty and long placeholder/21-char CIN clipped at `320px`.
  3. **Desktop metadata grid alignment & crowding (`lg:grid-cols-4`):** Inline `h-7` Copy button pushed the CIN baseline ~4–5px lower than neighboring columns and crowded `State`.
  4. **Redundant Welcome examples & orphan word:** `Quick examples:` repeated chips already visible below the search bar; desktop hero subtitle wrapped one orphan word (`abbreviations.`).
  5. **Mobile card density & touch targets:** 1-column mobile grid stacked cards to `339–401px`; `Clear search` was `16px` tall; `Copy` was `28px`; `<select>` controls were `40px`.
  6. **Minor copy consistency:** Filtered-out empty state mixed curly `“…”` with straight `"Gujarat"`; `Did you mean` lacked a colon.
- **Human feedback or decision:** Human requested the live-browser senior designer audit, reviewed Checkpoint 3 fixes, and authorized continuation (`proceed`) to Phase 5 & Phase 6.
- **Changes implemented (targeted fixes, no redesign):**
  - `Header.tsx`: Show `FileSure` + `600 records` cleanly below `360px`/`sm:` (zero truncation at `320px`).
  - `SearchBar.tsx`: Concise placeholder (`Name, old name, or CIN...`), conditional `pr-10 sm:pr-11` only when non-empty, `pl-9 sm:pl-11`, `min-h-[34px]` chips.
  - `CompanyCard.tsx`: `lg:grid-cols-[1.65fr_1fr_0.9fr_0.95fr]` giving CIN generous width (`325px` at `1440px`), `min-h-[28px]` flex alignment across all 4 `<dd>` cells, `grid-cols-2` on mobile (placing `State` and `Incorporated` side-by-side, shrinking card height to `313.6px`), `h-8 sm:h-7` Copy button.
  - `FilterToolbar.tsx`: `h-11 sm:h-10` selects (`44px` mobile touch target).
  - `EmptyAndNoResults.tsx` & `App.tsx`: Removed duplicate `Quick examples:` row from Welcome card, balanced hero subtitle (`text-balance`, single line on desktop), consistent curly quotes, `Did you mean:` colon, `min-h-[36px]` padded `Clear search` button.
- **Verification performed (automated + live browser):**
  - `npm run typecheck`: exited 0.
  - `npm run lint`: exited 0.
  - `npm run test`: **50/50 passed**.
  - `npm run build`: exited 0 (`CSS 26.02 kB / gzip 6.25 kB`, `JS 436.28 kB / gzip 113.07 kB`).
  - **Live browser re-verification (`http://localhost:4173/`):** 0 console errors/warnings; zero horizontal overflow at `1440×900`, `390×844`, and `320×740`; all 6 fixes verified resolved (`final_step_69.png` visually inspected).
- **Actual outcome:** Crisp, aligned, overflow-free responsive UI across desktop and `320px` mobile with all existing functionality preserved.
- **Related Git commit:** `c3215f8`

---

## Entry 7 — Phase 5 QA / Playwright E2E & Phase 6 Documentation / Screenshots

- **Date and checkpoint:** 2026-12-29 — Preparing for **Checkpoint 4** (Final Submission Audit)
- **User instruction:** `proceed` (authorized advancing past Checkpoint 3 into Phases 5 and 6).
- **Problem or objective:** Execute end-to-end Playwright testing across desktop and mobile, run final QA checks and benchmark, capture genuine screenshots from the production build, complete all technical documentation, and prepare Vercel hosting config.
- **AI-proposed solution:**
  - Installed `@playwright/test` (`1.66.1`) and Chromium binary.
  - Added `playwright.config.ts`, `tests/e2e/app.spec.ts` (6 specs × 2 projects = 12 E2E tests), and `scripts/capture-screenshots.ts`.
  - Captured 7 genuine screenshots into `screenshots/` directly from `vite preview` serving `dist/` (visually spot-checked `01-initial-desktop.png`, `04-former-name-match.png`, `07-mobile-layout.png`).
  - Added `vercel.json` (static SPA rewrite + `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
  - Completed `README.md`, `docs/TEST_REPORT.md`, `docs/DEMO_SCRIPT.md`, and updated `docs/ARCHITECTURE.md`.
- **Human feedback or decision:** _Pending — waiting for Human Review Checkpoint 4 (Final Submission Audit)._
- **Issues discovered & fixed during Phase 5:**
  - `npm run test` picked up Playwright's `tests/e2e/app.spec.ts` inside Vitest, causing 1 suite collection error. Fixed by adding `exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**']` in `vite.config.ts`.
  - First screenshot run used `Start-Process npx` which exited before binding `127.0.0.1:4173`; reran cleanly against a managed Vite preview daemon and captured all 7 PNGs.
- **Verification performed (automated):**
  - `npm run typecheck`: exited 0.
  - `npm run lint`: exited 0.
  - `npm run test`: **50/50 passed** (`dataset`: 9, `search`: 30, `app.test.tsx`: 11).
  - `npm run test:e2e`: **12/12 passed** (`desktop-chromium` + `mobile-chromium`, zero console errors, zero overflow down to `320px`).
  - `npm run benchmark`: Tuning avg `10.17 ms` / p95 `18.95 ms`; Eval Top-1 `91.6%`, Top-5 `100.0%`, MRR `0.950`, FP `0.0%`, avg `10.68 ms` / p95 `21.96 ms`.
  - `npm run build`: exited 0 (`dist/index.html` `0.64 kB`, CSS `26.17 kB / 6.26 kB gz`, JS `436.28 kB / 113.07 kB gz`).
  - Disclosed as not run: Lighthouse / `axe-core` scan (pending post-deployment); live Vercel deploy requires user GitHub/Vercel authorization.
- **Actual outcome:** Repository is production-built, thoroughly tested, screenshot-verified, documented, and ready for final submission audit + manual Vercel deploy.
- **Related Git commit:** `cac176e`, `0c7e797`

---

## Entry 8 — Checkpoint 4 Independent Evaluator Audit & Final Formatting

- **Date and checkpoint:** 2026-12-29 — **Checkpoint 4 Review** (Final Submission Audit)
- **User instruction:** "Act as an independent FileSure internship assignment evaluator. Audit the project against AI steering (35), system architecture (20), functionality (20), presentation (15) and design (10). Provide an evidence-based estimated score, identify remaining weaknesses, fix actionable issues, rerun validation and verify deployment. Do not fabricate results or award unsupported points."
- **Audit findings:**
  - Verified zero `dangerouslySetInnerHTML`, `console.log`, `TODO`, `FIXME`, `careers.filesure.in`, or `node:*` imports anywhere in `src/`.
  - Verified `data/companies.csv` SHA-256 unchanged (`fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`).
  - Visually inspected remaining 4 screenshots (`02`, `03`, `05`, `06`) — all 7 genuine screenshots now inspected.
  - Verified all 22 relative links in `README.md` resolve (`True`).
  - **Actionable issue 1:** `npm run format:check` had 24 Prettier style warnings (never run previously).
  - **Actionable issue 2:** `Clear search` mobile touch target was `36px` tall (slightly below strict `44px` guideline).
  - **External blocker (cannot fix without user auth):** No `git remote` configured and `vercel` CLI is not installed; live public deployment URL is therefore **unverified / not yet deployed**.
  - **Minor non-blocking notes:** Static facet counts inside `<select>` show dataset-wide counts even while a query is active (standard, though dynamic counts could be a future polish); Lighthouse and `axe-core` were not run locally; untracked root duplicate `companies.csv` remains outside Git.
- **Human feedback or decision:** Human requested final evaluator audit. Live deployment and final submission push remain pending human action.
- **Changes implemented:**
  - Added `.prettierignore` excluding immutable/generated files (`data/`, `src/data/`, `dist/`, `screenshots/`, `package-lock.json`).
  - Bumped `Clear search` button touch target to `min-h-[44px] sm:min-h-[36px]` in `src/App.tsx`.
  - Ran `npm run format` across codebase and docs.
- **Verification performed (automated):**
  - `npm run format:check`: **All matched files use Prettier code style!**
  - `npm run typecheck`: exited 0.
  - `npm run lint`: exited 0.
  - `npm run test`: **50/50 passed** (`dataset`: 9, `search`: 30, `app`: 11).
  - `npm run build`: exited 0 (`dist/index.html` 0.64 kB, CSS 26.23 kB / 6.27 kB gz, JS 436.31 kB / 113.08 kB gz).
  - `npm run test:e2e`: **12/12 passed** (`desktop-chromium` + `mobile-chromium`, zero console errors, zero overflow at `320px`).
- **Actual outcome:** All actionable local code/formatting/touch-target issues fixed; live deployment remains the single P0 item requiring human GitHub/Vercel authorization.
- **Related Git commit:** `82bf901`

---

## Entry 9 — Final Release Engineering, Accessibility & Lighthouse Audit

- **Date and checkpoint:** 2026-12-29 — Final release readiness (post-Checkpoint 4)
- **User instruction:** Complete final release tasks: Lighthouse audit, `@axe-core/playwright` desktop/mobile audits, fix real a11y/perf issues, review/fix facet counts during active searches, SHA-256 compare & remove duplicate root `companies.csv`, review `.gitignore`, verify tracked files, rerun full validation suite, update docs, commit, and provide GitHub + Vercel deploy steps.
- **Issues found & fixed:**
  1. **Duplicate root CSV:** SHA-256 confirmed `companies.csv` == `data/companies.csv` (`FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09`); deleted redundant root `companies.csv`.
  2. **Misleading facet counts during active search:** Replaced static dataset-wide dropdown counts in `useCompanySearch.ts` with single-pass cross-filtered `stateFacetCounts` & `statusFacetCounts` (+1 integration test).
  3. **`@axe-core/playwright` WCAG 2.2 AA violations (2 real serious issues):**
     - `color-contrast`: `Footer.tsx` `text-slate-400` → `text-slate-600` (and `SearchBar.tsx` placeholder/clear button `text-slate-400 → text-slate-500`).
     - `label-content-name-mismatch` (SC 2.5.3): `FilterToolbar.tsx` active filter chip `aria-label` updated to include visible text verbatim (`"State: Gujarat, remove filter"` / `"Status: ..., remove filter"`).
  4. **Lighthouse fixes:** Added `public/favicon.svg` + `<link rel="icon">` (eliminated 404 console error, Best Practices `96 → 100`), added `public/robots.txt` (SEO `91 → 100`), and deferred `createSearchEngine()` + 600-item sort lazily until first search/filter/browse (`index.js` mobile scripting `799 ms → 579 ms`, −27.5%).
  5. **`.gitignore` hardened:** Added `*.tsbuildinfo`, `lighthouse-report*.json`, `lighthouse-report*.html`.
  6. **Playwright config resilience:** Set `timeout: 60_000` and `webServer.timeout: 60_000`.
- **Verification performed (automated):**
  - `npm run format:check`: **PASS**
  - `npm run typecheck`: **PASS**
  - `npm run lint`: **PASS**
  - `npm run test`: **51/51 passed** (`dataset`: 9, `search`: 30, `app`: 12)
  - `npm run benchmark`: Eval Top-1 `91.6%`, Top-5 `100.0%`, MRR `0.950`, FP `0.0%` (loaded run avg `50.40 ms` / p95 `100.53 ms`; prior unloaded run `10.68 ms` / `21.96 ms`)
  - `npm run build`: **PASS** (`index.html` `0.70 kB`, CSS `26.23 kB / 6.27 kB gz`, JS `437.23 kB / 113.34 kB gz`)
  - `npx playwright test --workers=2`: **18/18 passed** (12 E2E + 6 `@axe-core/playwright` WCAG 2.2 AA suites, **0 violations** desktop & mobile)
  - Lighthouse Mobile (after): Perf `66*`, A11y **`100`**, Best Practices **`100`**, SEO **`100`**, CLS **`0`**, FCP/LCP `1.5 s`
  - Lighthouse Desktop (after): Perf `76*`, A11y **`100`**, Best Practices **`100`**, SEO **`100`**, CLS **`0`**, FCP/LCP `0.9 s`
  - \*Local Performance/TBT affected by Windows host CPU load (`Unattributable` 4.4s mobile / 0.7s desktop); re-run against live Vercel URL post-deploy.
- **Actual outcome:** Repository is spotless, formatted, release-ready, and waiting only for GitHub push + Vercel import.
- **Related Git commit:** `761a43d`

---

## Entry 10 — Human Acceptance Testing (Manual Verification on Brave Browser)

- **Date and checkpoint:** 2026-12-29 — Final human acceptance testing (pre-publication)
- **User instruction:** Reported personal completion of manual functionality testing, responsive design testing (`320px`, `375px`, `390px`, `768px`, `1024px`, `1440px`), UI/UX evaluation, keyboard navigation, and browser behaviour testing. Asked the assistant to confirm whether any issues were encountered before recording outcomes, and to avoid source-code changes unless issues were reported.
- **Assistant follow-up:** Asked whether any issues were encountered across functionality, responsiveness, UI/UX, keyboard navigation, or browser behaviour, and confirmed no files were edited before receiving feedback.
- **Human feedback or decision:** `"i used brave browser for testing and everything is working correctly"` — zero issues reported.
- **Changes implemented:** Documentation only (`docs/AI_STEERING.md`, `docs/TEST_REPORT.md`, `PLAN.md`). Zero application source-code modifications or new features.
- **Verification performed (manual — human):**
  - Browser: **Brave**
  - Functionality testing: Passed (reported working correctly)
  - Responsive design testing (`320px`, `375px`, `390px`, `768px`, `1024px`, `1440px`): Passed (reported working correctly)
  - UI/UX evaluation: Passed (reported working correctly)
  - Keyboard navigation & browser behaviour testing: Passed (reported working correctly)
- **Actual outcome:** Human acceptance testing passed with no reported defects. Repository is clean and ready for GitHub publishing and Vercel deployment.
- **Related Git commit:** `abb956a`

---

## Entry 11 — Final Checkpoint: Live Production Verification

- **Date and checkpoint:** 2026-12-29 — Final Checkpoint (Live Production Verification)
- **User instruction:** Verify the live Vercel deployment (`https://file-sure-company-search-ebon.vercel.app/`) end-to-end with browser automation, 6 responsive viewports, axe-core audits, 3× mobile + 3× desktop Lighthouse runs, final local checks, updated docs, independent rubric evaluation, and push verified final docs commit.
- **Verification performed (live production + local):**
  - Public Vercel URL returned HTTP `200` with `0` console errors, `0` page errors, and `0` failed requests.
  - All 14 live functional checks passed (exact, partial, typo, former-name, duplicate disambiguation, context-aware `Karnataka (1)`, combined filter, exact CIN + Copy + reload, Back/Forward, sort + pagination, no-results recovery, invalid `@@@`, `240 → 200` clamp, keyboard skip link).
  - Zero horizontal overflow across all 6 viewports (`320`, `375`, `390`, `768`, `1024`, `1440px`).
  - `@axe-core/playwright` WCAG 2.2 AA: **0 violations** across 9 live states (6 desktop + 3 mobile).
  - Lighthouse production medians (3 runs each): Desktop **`100 / 100 / 100 / 100`** (`FCP/LCP 246 ms`, `CLS 0`, `TBT 0 ms`) · Mobile **`96 / 100 / 100 / 100`** (`FCP/LCP 932 ms`, `CLS 0`, `TBT 217 ms`, up from local `66`/`76`).
  - Local checks: `format:check`, `typecheck`, `lint`, `test` (`51/51`), `benchmark` (`Top-5 100.0%`, `FP 0.0%`, avg `16.88 ms`), `build`, and `playwright` (`18/18`) all passed.
- **Changes implemented:** Documentation updates only (`README.md`, `docs/TEST_REPORT.md`, `docs/DEMO_SCRIPT.md`, `docs/AI_STEERING.md`, `PLAN.md`). Zero application source-code changes required.
- **Actual outcome:** Production deployment is live, verified, fast, accessible, and submission-ready.
- **Related Git commit:** `docs: verify live production deployment and update final metrics`
