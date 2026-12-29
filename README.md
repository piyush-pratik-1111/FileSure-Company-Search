# FileSure Company Search

Client-side company search application built for the FileSure internship selection assignment over the provided dataset of **600 fictional Indian companies**.

Designed for Chartered Accountants, lawyers, business owners, and compliance professionals who need to find entities reliably despite typos, abbreviations, former names, or duplicate registered names.

> **Live Demo:** **[https://file-sure-company-search-ebon.vercel.app/](https://file-sure-company-search-ebon.vercel.app/)**  
> **GitHub Repository:** [https://github.com/piyush-pratik-1111/FileSure-Company-Search](https://github.com/piyush-pratik-1111/FileSure-Company-Search)

**Production Lighthouse (median of 3 runs):** Desktop **`100 / 100 / 100 / 100`** (`LCP 246 ms`, `TBT 0 ms`, `CLS 0`) · Mobile **`96 / 100 / 100 / 100`** (`LCP 932 ms`, `TBT 217 ms`, `CLS 0`).  
**Verification:** `51/51` Vitest unit & integration tests · `18/18` Playwright E2E & `@axe-core/playwright` WCAG 2.2 AA suites · `100.0%` Top-5 / `0.0%` FP search benchmark (`avg 16.88 ms`).

---

## Core Features

- **Hybrid deterministic + fuzzy search** over registered name (`name`), former name (`old_name`), and company number / CIN (`company_number`).
- **Typo & transposition tolerance** (missing, extra, substituted, and adjacent transposed characters, plus merged/split words).
- **Legal suffix & punctuation normalization** (`Private Limited` ↔ `Pvt Ltd` ↔ `Pvt. Ltd.` ↔ `Private Ltd`, `Limited` ↔ `Ltd`, `(India)` ↔ `India`).
- **Collision-safe ranking** — exact and suffix-normalized current names outrank all 53 colliding former names while surfacing former-name matches with clear indigo badges and `Formerly known as:` callouts.
- **Strict identifier handling** — exact CINs rank first; separators/case are normalized; near-miss CIN typos (dist ≤ 2) are clearly labeled approximate and never silently substituted as exact.
- **Duplicate-name disambiguation** — all 132 exact (138 normalized) duplicate names remain distinct records keyed by `company_number`, showing CIN (with copy action), state, incorporation date, text+icon status badge, paid-up capital (`en-IN`), and a `Shared name · N entities` cue.
- **Dynamic filtering & sorting** — filter independently or together by `state` (10) and `status` (4) with context-aware cross-filtered counts; sort by relevance or alphabetically; filters apply before pagination (`20`/page).
- **URL state synchronization** — shareable `?q=&state=&status=&sort=` URLs with refresh and browser Back/Forward support (no history spam while typing).
- **Edge & recovery states** — welcoming initial guide, `Browse all 600`, filtered-out recovery (`Clear filters to see N`), true no-results with conservative clickable `Did you mean:` suggestions, punctuation-only invalid input state, and visible `200`-character query clamping on typing, paste, and URL params.
- **Accessible & safe** — WCAG 2.2 AA basics (skip link, explicit labels, `aria-live="polite"` result announcements, visible focus rings, icon + text statuses, `prefers-reduced-motion`), zero `dangerouslySetInnerHTML`.

---

## Screenshots

Captured directly from the production build via `npm run capture:screenshots`:

|              Initial Welcome (`1440×900`)              |            Exact CIN Search (`1440×900`)             |
| :----------------------------------------------------: | :--------------------------------------------------: |
| ![Initial Welcome](screenshots/01-initial-desktop.png) | ![Exact CIN Search](screenshots/02-exact-search.png) |

|          Misspelled Search (`Chnadika Textiles`)           |        Former-Name Match (`Everline Foods Pvt Ltd`)        |
| :--------------------------------------------------------: | :--------------------------------------------------------: |
| ![Misspelled Search](screenshots/03-misspelled-search.png) | ![Former-Name Match](screenshots/04-former-name-match.png) |

|   Filtered Results (`Manthan Logistics` + `Karnataka`)   |       No-Results Recovery (`Bluepeak Trading Mumbai`)       |
| :------------------------------------------------------: | :---------------------------------------------------------: |
| ![Filtered Results](screenshots/05-filtered-results.png) | ![No-Results Recovery](screenshots/06-no-results-state.png) |

**Mobile Layout (`390×844`):**

<img src="screenshots/07-mobile-layout.png" alt="Mobile Layout" width="320" />

---

## Technology Stack

- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, Lucide React
- **Search & Data:** Fuse.js (bounded fuzzy candidate retrieval), Papa Parse (build-time CSV ingestion), custom normalization, dynamic IDF token alignment, optimal string alignment (Damerau-Levenshtein)
- **Testing & QA:** Vitest, React Testing Library, Playwright, `@axe-core/playwright`, Lighthouse, ESLint, Prettier
- **Hosting:** Static SPA (preconfigured for Vercel via [`vercel.json`](vercel.json))

Zero backend servers, databases, authentication, paid APIs, or runtime external network requests.

---

## Architecture

```mermaid
flowchart TD
    CSV["data/companies.csv (600 rows, immutable)"]
    Prep["scripts/prepare-data.ts (Papa Parse + Validation)"]
    JSON["src/data/companies.json + dataset-meta.json"]
    UI["React UI (src/App.tsx + src/components/)"]
    Hook["useCompanySearch.ts (Singleton Index, Debounce, URL Sync)"]
    Engine["Pure Search Engine (src/lib/search/)"]

    CSV --> Prep
    Prep --> JSON
    JSON --> Engine
    UI <--> Hook
    Hook <--> Engine
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full diagram and layer breakdown, and [docs/DECISIONS.md](docs/DECISIONS.md) for ADRs 001–007.

---

## Search Algorithm Summary

The pure-TypeScript engine in `src/lib/search/` initializes once and ranks deterministically across 11 tiers:

1. Exact CIN (`exact_cin`)
2. Exact current name (`exact_name`)
3. Normalized exact current name (`normalized_name` — `Pvt Ltd` ↔ `Private Limited`, `(India)` ↔ `India`)
4. Exact former name (`exact_old_name`)
5. Normalized exact former name (`normalized_old_name`)
6. Conservative CIN prefix/suffix or typo (`dist ≤ 2`, flagged approximate)
7. Core exact match (order-independent, suffix-stripped, compact merged)
8. Strong prefix / multi-token match
9. Contiguous partial match
10. High-confidence fuzzy match (length-scaled Damerau-Levenshtein)
11. Lower-confidence fuzzy / IDF-weighted fallback (pruned when full-query matches exist)

Active companies **never** receive a ranking bonus over inactive companies. Ties break deterministically by `company_number`.

Full methodology, thresholds, and reproducible metrics: [docs/SEARCH_QUALITY.md](docs/SEARCH_QUALITY.md).

---

## Dataset Information

- **Source:** `data/companies.csv` (copied unchanged from official assignment CSV; SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`)
- **Records:** `600` fictional Indian companies (`PTC`: 506, `PLC`: 94)
- **Columns (7):** `company_number`, `name`, `old_name` (90 populated, 510 null), `state` (10), `incorporated` (1985–2024), `status` (4), `paid_up_capital_inr` (₹2L–₹4.99Cr)
- **Data quality highlights:** 132 exact / 138 normalized duplicate names; 30 raw / 53 suffix-normalized `old_name` collisions with current names; 0 duplicate CINs; 0 validation warnings.

Full analysis: [docs/DATASET.md](docs/DATASET.md).

---

## Commands

```powershell
# Install dependencies
npm install

# Validate CSV and regenerate src/data/companies.json + dataset-meta.json
npm run prepare:data

# Start local dev server
npm run dev

# Static analysis
npm run typecheck
npm run lint

# Tests & benchmark
npm run test              # All Vitest unit + integration tests
npm run test:unit         # Unit tests only
npm run test:integration  # Integration tests only
npm run test:e2e          # Playwright E2E tests (desktop + mobile)
npm run benchmark         # Reproducible search quality benchmark

# Production build & preview
npm run build
npm run preview

# Capture screenshots from preview server (requires running preview server on :4173)
npm run capture:screenshots
```

---

## Deployment

### Vercel (recommended)

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Vercel automatically detects Vite and [`vercel.json`](vercel.json) (`buildCommand: npm run build`, `outputDirectory: dist`).
4. No environment variables or secrets are required.
5. After deploy, verify search, filters, URL reload (`?q=Everline+Foods+Pvt+Ltd`), mobile `320px` layout, no-results state, and zero console errors.

---

## Known Limitations

- Dataset records are fictional and small (600 entities); larger multi-million-row registries would require server-side indexing.
- No phonetic matching (e.g., `ph` ↔ `f` multi-edit errors) to avoid extra false positives on the compact 43-token vocabulary.
- Very short (3–4 char) brand stems cap edit distance at `1` to suppress noise.
- Mobile Lighthouse Run 1 recorded a cold-run TBT spike (`69` / `3,211 ms`), whereas Runs 2 and 3 scored `96` (`217 ms`) and `100` (`85 ms`), yielding a median of **`96`** (`100` desktop across all 3 runs).

---

## Documentation & AI Steering Evidence

- [AGENTS.md](AGENTS.md) — Persistent engineering contract
- [PLAN.md](PLAN.md) — Phase-by-phase progress and checkpoints
- [docs/AI_STEERING.md](docs/AI_STEERING.md) — Truthful chronological steering log, audits, failures, and fixes
- [docs/DECISIONS.md](docs/DECISIONS.md) — Architecture decision records (ADR-001 to ADR-007)
- [docs/DATASET.md](docs/DATASET.md) — Schema and data quality report
- [docs/SEARCH_QUALITY.md](docs/SEARCH_QUALITY.md) — Benchmark methodology and before/after metrics
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md) — Verified test, E2E, and build results
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) — Two-minute demo walkthrough

_AI-assisted development disclosure:_ This project was developed iteratively using an AI coding assistant under human-reviewed checkpoints (Checkpoint 1 architecture audit, Checkpoint 2 IR specialist audit, Checkpoint 3 live-browser product design audit, Checkpoint 4 final audit). Actual prompts, decisions, failures, and automated verifications are documented honestly in [docs/AI_STEERING.md](docs/AI_STEERING.md).
