# Test & Verification Report — FileSure Company Search

Date of final run: **2026-12-29** · Environment: Windows, Node `v24.15.0`, npm `12.0.2`.

---

## 1. Automated Verification Matrix

| Check                           | Command                    | Result   | Details                                                                                                                                                          |
| ------------------------------- | -------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data validation & preprocessing | `npm run prepare:data`     | **PASS** | 600 records, 90 with `old_name`, 132 exact / 138 normalized duplicate names, 30 raw / 53 suffix-normalized `old_name` collisions, 0 validation warnings          |
| TypeScript strict check         | `npm run typecheck`        | **PASS** | `tsc --noEmit` exited 0 (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`)                                                           |
| ESLint                          | `npm run lint`             | **PASS** | `eslint .` exited 0                                                                                                                                              |
| Vitest unit tests               | `npm run test:unit`        | **PASS** | **39/39 passed** (`dataset.test.ts`: 9, `search.test.ts`: 30)                                                                                                    |
| Vitest integration tests        | `npm run test:integration` | **PASS** | **11/11 passed** (`app.test.tsx`)                                                                                                                                |
| Full Vitest suite               | `npm run test`             | **PASS** | **50/50 passed** (7.56s total)                                                                                                                                   |
| Playwright E2E suite            | `npm run test:e2e`         | **PASS** | **12/12 passed** across Desktop Chrome (`1440×900`) and Mobile Pixel 5 (`390×844`) + `320×740` overflow check (12.4s total)                                      |
| Search quality benchmark        | `npm run benchmark`        | **PASS** | Evaluation split (`seed 99117733`): Top-1 **91.6%**, Top-5 **100.0%**, MRR **0.950**, FP **0.0%** (incl. 10 hard negatives), avg **10.68 ms** / p95 **21.96 ms** |
| Production build                | `npm run build`            | **PASS** | `dist/index.html` `0.64 kB` (`0.39 kB` gz), CSS `26.17 kB` (`6.26 kB` gz), JS `436.28 kB` (`113.07 kB` gz)                                                       |

---

## 2. Playwright E2E Coverage (`tests/e2e/app.spec.ts`)

Both `desktop-chromium` (`1440×900`) and `mobile-chromium` (`390×844`) executed and passed all 6 specs:

1. Initial welcome state renders cleanly with zero console errors, zero page errors, and zero horizontal overflow.
2. Exact CIN search (`U63241UP2023PTC100000`), copy-CIN `Copied` feedback, and URL state restoration on full page reload.
3. Misspelled (`Chnadika Textiles`), former-name (`Everline Foods Pvt Ltd`), and duplicate-name (`Manthan Logistics`) flows with explanation badges.
4. Combined `State = Maharashtra` + `Status = Active` filters, filtered-out recovery (`State = Gujarat` on UP CIN → `Clear filters to see 1`), and browser Back/Forward restoration.
5. True no-results (`Bluepeak Trading Mumbai`) + clickable `Did you mean: Bluepeak` chip, invalid punctuation-only (`@@@`), and `240`-char URL param truncation to `200` chars with visible banner.
6. Zero horizontal overflow at `320×740` width on both welcome state and CIN result card, with keyboard-only submit.

---

## 3. Accessibility & Responsive Notes

- **Verified:**
  - Skip-to-search-input link, semantic `<header>`/`<main>`/`<footer>`/`<form role="search">`/`<article>`/`<nav>` landmarks.
  - Explicit `<label>` associations on search input, State select, Status select, and Sort select.
  - Polite `aria-live="polite"` `role="status"` region announcing dynamic result counts and empty/error states.
  - Status indicators always combine icon + text label (never color alone).
  - Visible focus-visible outlines (`#0f766e`) and `prefers-reduced-motion: reduce` support.
  - Zero `dangerouslySetInnerHTML` usage anywhere in `src/`.
  - Zero console errors/warnings in both live browser inspection and Playwright E2E.
- **Not yet run / disclosed honestly:**
  - Lighthouse audit and formal `axe-core` scan were not run in this environment (recommend running Chrome DevTools Lighthouse on the deployed Vercel URL post-deployment).
  - `Clear search` link button is `36px` tall (clean on desktop, slightly below strict `44px` mobile target).

---

## 4. Genuine Screenshots Captured (`screenshots/`)

Captured via `npm run capture:screenshots` against `vite preview` serving the production `dist/` bundle:

- `01-initial-desktop.png` (`1440×900`)
- `02-exact-search.png` (`1440×900`)
- `03-misspelled-search.png` (`1440×900`)
- `04-former-name-match.png` (`1440×900`)
- `05-filtered-results.png` (`1440×900`)
- `06-no-results-state.png` (`1440×900`)
- `07-mobile-layout.png` (`390×844`, full page)

---

## 5. Issues Found & Fixed During Phase 5

- **Vitest collected Playwright spec:** Running `npm run test` failed because `vite.config.ts` included `tests/**/*.{test,spec}.{ts,tsx}` without excluding `tests/e2e/**`. Fixed by adding `exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**']`; re-ran `npm run test` → **50/50 passed**.
