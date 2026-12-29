# Test & Verification Report — FileSure Company Search

Date of final release verification: **2026-12-29** · Environment: Windows, Node `v24.15.0`, npm `12.0.2`.

---

## 1. Automated Verification Matrix

| Check                           | Command                           | Result   | Details                                                                                                                                                                                                                                |
| ------------------------------- | --------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code formatting                 | `npm run format:check`            | **PASS** | `All matched files use Prettier code style!`                                                                                                                                                                                           |
| Data validation & preprocessing | `npm run prepare:data`            | **PASS** | 600 records, 90 with `old_name`, 132 exact / 138 normalized duplicate names, 30 raw / 53 suffix-normalized `old_name` collisions, 0 validation warnings                                                                                |
| TypeScript strict check         | `npm run typecheck`               | **PASS** | `tsc --noEmit` exited 0 (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`)                                                                                                                                 |
| ESLint                          | `npm run lint`                    | **PASS** | `eslint .` exited 0                                                                                                                                                                                                                    |
| Vitest unit tests               | `npm run test:unit`               | **PASS** | **39/39 passed** (`dataset.test.ts`: 9, `search.test.ts`: 30)                                                                                                                                                                          |
| Vitest integration tests        | `npm run test:integration`        | **PASS** | **12/12 passed** (`app.test.tsx`, incl. cross-filtered context-aware facet counts)                                                                                                                                                     |
| Full Vitest suite               | `npm run test`                    | **PASS** | **51/51 passed**                                                                                                                                                                                                                       |
| Playwright E2E + axe-core       | `npx playwright test --workers=2` | **PASS** | **18/18 passed** (12 E2E + 6 `@axe-core/playwright` WCAG 2.2 AA suites across Desktop Chrome `1440×900` and Mobile Pixel 5 `390×844` + `320×740` overflow check)                                                                       |
| Search quality benchmark        | `npm run benchmark`               | **PASS** | Evaluation split (`seed 99117733`): Top-1 **91.6%**, Top-5 **100.0%**, MRR **0.950**, FP **0.0%** (incl. 10 hard negatives). Unloaded run avg **10.68 ms** / p95 **21.96 ms**; loaded release run avg **50.40 ms** / p95 **100.53 ms** |
| Production build                | `npm run build`                   | **PASS** | `dist/index.html` `0.70 kB` (`0.42 kB` gz), CSS `26.23 kB` (`6.27 kB` gz), JS `437.23 kB` (`113.34 kB` gz)                                                                                                                             |

---

## 2. `@axe-core/playwright` WCAG 2.2 AA Audit Results

Audited across both `desktop-chromium` (`1440×900`) and `mobile-chromium` (`390×844`) with tags `['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']`:

- Initial search page — **0 violations**
- Search results (`Everline Foods Pvt Ltd` former-name & `Manthan Logistics` duplicate-name) — **0 violations**
- True no-results state (`Bluepeak Trading Mumbai`) — **0 violations**
- Filtered-out no-results state (`U63241UP2023PTC100000` + `State = Gujarat`) — **0 violations**
- Invalid punctuation-only state (`@@@`) — **0 violations**

### Real Issues Found & Fixed by axe-core

1. **`[serious] color-contrast`:** Right-side footer text (`text-slate-400` on white) failed WCAG 4.5:1 AA across all states → updated to `text-slate-600` in [Footer.tsx](file:///c:/Users/user/Desktop/FileSure/src/components/layout/Footer.tsx). Also raised search placeholder/clear icon contrast in [SearchBar.tsx](file:///c:/Users/user/Desktop/FileSure/src/components/search/SearchBar.tsx) (`text-slate-400 → text-slate-500`).
2. **`[serious] label-content-name-mismatch` (WCAG 2.5.3):** Active filter chip `aria-label` (`"Remove state filter Gujarat"`) did not contain visible text (`"State: Gujarat"`) → updated to `"State: Gujarat, remove filter"` and `"Status: ..., remove filter"` in [FilterToolbar.tsx](file:///c:/Users/user/Desktop/FileSure/src/components/filters/FilterToolbar.tsx).

---

## 3. Lighthouse Audit Results (`http://127.0.0.1:4173/`, Local Production Build)

Executed via Lighthouse CLI using Playwright's Chromium binary against `vite preview` serving `dist/`:

| Run                       | Performance | Accessibility | Best Practices |     SEO |       FCP |       LCP |   CLS |        TBT | `index.js` Scripting |
| ------------------------- | ----------: | ------------: | -------------: | ------: | --------: | --------: | ----: | ---------: | -------------------: |
| **Mobile (Before fixes)** |          69 |           100 |             96 |      91 |     0.9 s |     0.9 s |     0 |   4,400 ms |               799 ms |
| **Mobile (After fixes)**  |        66\* |       **100** |        **100** | **100** |     1.5 s |     1.5 s | **0** | 4,560 ms\* |  **579 ms (−27.5%)** |
| **Desktop (After fixes)** |        76\* |       **100** |        **100** | **100** | **0.9 s** | **0.9 s** | **0** |   490 ms\* |           **168 ms** |

### Real Lighthouse Fixes Applied

- Added `public/favicon.svg` + `<link rel="icon">` in `index.html` → eliminated `favicon.ico` 404 console error (**Best Practices `96 → 100`**).
- Added `public/robots.txt` (`User-agent: *\nAllow: /`) → **SEO `91 → 100`**.
- Deferred `createSearchEngine()` and 600-item sort lazily until first search/filter/browse in [useCompanySearch.ts](file:///c:/Users/user/Desktop/FileSure/src/hooks/useCompanySearch.ts) → reduced `index.js` mobile scripting from **799 ms → 579 ms (−27.5%)**.

\* **Honest note on local Performance / TBT:** Headless Chromium reported large `Unattributable` main-thread durations (`3,920–4,397 ms` mobile, `720 ms` desktop) alongside temporarily throttled host CPU on Windows during this session (the same Node benchmark jumped from `10.68 ms` to `50.40 ms`). Re-run Lighthouse in Chrome DevTools / PageSpeed Insights against the live Vercel URL after deployment to obtain clean edge/CDN performance numbers.

---

## 4. Playwright E2E Coverage (`tests/e2e/app.spec.ts`)

All 6 specs passed on both `desktop-chromium` (`1440×900`) and `mobile-chromium` (`390×844`):

1. Initial welcome state renders cleanly with zero console/page errors and zero horizontal overflow.
2. Exact CIN search (`U63241UP2023PTC100000`), copy-CIN `Copied` feedback, and URL state restoration on full page reload.
3. Misspelled (`Chnadika Textiles`), former-name (`Everline Foods Pvt Ltd`), and duplicate-name (`Manthan Logistics`) flows with explanation badges.
4. Combined `State = Maharashtra` + `Status = Active` filters, filtered-out recovery (`State = Gujarat` on UP CIN → `Clear filters to see 1`), and browser Back/Forward restoration.
5. True no-results (`Bluepeak Trading Mumbai`) + clickable `Did you mean: Bluepeak` chip, invalid punctuation-only (`@@@`), and `240`-char URL param truncation to `200` chars with visible banner.
6. Zero horizontal overflow at `320×740` width on both welcome state and CIN result card, with keyboard-only submit.

---

## 5. Genuine Screenshots (`screenshots/`)

- `01-initial-desktop.png`, `02-exact-search.png`, `03-misspelled-search.png`, `04-former-name-match.png`, `05-filtered-results.png`, `06-no-results-state.png` (`1440×900`)
- `07-mobile-layout.png` (`390×844`, full page)

---

## 6. Issues Found & Fixed Across QA / Release Engineering

- **Vitest collected Playwright spec:** Added `exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**']` in `vite.config.ts`.
- **Context-aware facet counts:** Updated `useCompanySearch.ts` to compute cross-filtered `stateFacetCounts` and `statusFacetCounts` from a single unfiltered search pass (e.g., searching `Manthan Logistics` shows `Karnataka (1)` instead of dataset-wide `(62)`).
- **Duplicate root CSV removed:** Verified `companies.csv` and `data/companies.csv` shared identical SHA-256 (`FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09`), then deleted the redundant root `companies.csv`.
- **`.gitignore` hardened:** Added `*.tsbuildinfo`, `lighthouse-report*.json`, and `lighthouse-report*.html`.

---

## 7. Manual Verification / Human Acceptance Testing

- **Date:** 2026-12-29
- **Browser:** Brave (reported by user)
- **Scope tested personally by the user:**
  - Functionality testing
  - Responsive design testing (`320px`, `375px`, `390px`, `768px`, `1024px`, `1440px`)
  - UI/UX evaluation
  - Keyboard navigation
  - Browser behaviour testing
- **Reported outcome:** Everything is working correctly; no issues encountered.
- **Code changes requested:** None (documentation-only update recorded).
