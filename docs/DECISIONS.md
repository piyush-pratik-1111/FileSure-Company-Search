# Architecture Decision Records

## ADR-001: Client-Side Architecture Without Backend or Database

- **Context:** The dataset contains exactly 600 company records (~61 KB raw CSV).
- **Decision:** Build a purely client-side React + TypeScript + Vite SPA reading a build-time preprocessed JSON dataset bundled as a static asset.
- **Alternatives considered:** Node/Express API + SQLite/Postgres; serverless functions; fetching CSV at runtime from the external URL.
- **Rationale:** 600 records parse and index in a few milliseconds in browser memory, eliminating server costs, cold starts, network latency, and external runtime dependencies. Bundling preprocessed JSON ensures offline/resilient reliability after deployment.
- **Trade-offs:** Not suitable for millions of MCA records without moving indexing server-side (outside assignment scope).
- **Consequences:** Zero hosting cost, instant sub-50 ms searches, zero runtime external API failures, simple static deployment on Vercel.

## ADR-002: Build-Time Deterministic CSV Preprocessing

- **Context:** Runtime CSV parsing adds overhead and risks exposing malformed rows silently.
- **Decision:** Preserve `data/companies.csv` unchanged and run `scripts/prepare-data.ts` (Papa Parse + strict schema validation) via `npm run prepare:data` to emit `src/data/companies.json` and `src/data/dataset-meta.json`.
- **Alternatives considered:** Runtime Papa Parse fetching CSV; hand-converted JSON.
- **Rationale:** Reproducible, auditable, verifies all 600 records and CIN uniqueness at build time, derives filter facets (`states`, `statuses`) dynamically, and keeps runtime startup fast.
- **Trade-offs:** Must re-run `npm run prepare:data` if `data/companies.csv` changes.
- **Consequences:** Strong data integrity guarantee with SHA-256 provenance recorded in `dataset-meta.json`.

## ADR-003: Hybrid Deterministic + Fuzzy Search Engine (Planned for Phase 2)

- **Context:** Default Fuse.js ranking struggles with Indian legal suffix variants (`Pvt Ltd` vs `Private Limited`), parenthetical `(India)`, CIN exactness, and the 30 collisions where one company's `old_name` equals another company's current `name`.
- **Decision:** Implement an isolated, pure-TypeScript hybrid engine in `src/lib/search/` combining normalized exact/prefix/token lookup, conservative CIN matching, Fuse.js fuzzy candidate retrieval, Damerau-Levenshtein scoring, and deterministic tier-based ranking.
- **Alternatives considered:** Fuse.js only; simple substring matching; third-party search SaaS.
- **Rationale:** Guarantees exact identifier and exact name priority, supports transposition typos, produces explainable match metadata, and stays completely decoupled from React for fast unit testing and benchmarking.
- **Trade-offs:** Slightly more code than a bare Fuse.js wrapper, balanced by small, well-tested pure modules.
- **Consequences:** Predictable, explainable, and benchmarkable search quality.

## ADR-004: Record Identity & Duplicate Name Handling

- **Context:** 132 exact registered names repeat across up to 5 distinct legal entities, and 4 `old_name` values repeat.
- **Decision:** Always key, deduplicate, and reference companies by `company_number` (CIN). Display `company_number`, `state`, `incorporated`, `status`, and `paid_up_capital_inr` directly on each result card.
- **Alternatives considered:** Deduplicating by name; hiding metadata inside a collapsed drawer.
- **Rationale:** CAs and lawyers must immediately distinguish two identically named entities without extra clicks.
- **Trade-offs:** Slightly denser result cards, offset by clean visual hierarchy and tabular typography.
- **Consequences:** Zero silent loss of records and immediate disambiguation.

## ADR-005: Minimal Dependency Set

- **Context:** Strict two-day window and production maintainability.
- **Decision:** Use React 19, TypeScript (strict), Vite, Tailwind CSS, Lucide React, Fuse.js, Papa Parse, Vitest, React Testing Library, Playwright, ESLint, Prettier. No state-management libraries (Redux/Zustand) or CSS component frameworks.
- **Alternatives considered:** Next.js, Redux Toolkit, MUI/Chakra.
- **Rationale:** React state + URL query parameters cover the entire client-side state surface cleanly without bloat.
- **Trade-offs:** Manual Tailwind styling for UI primitives (small surface area).
- **Consequences:** Fast installs, small bundle size, easy code review.

## ADR-006: Safe Rendering & Accessibility by Design

- **Context:** User queries and matched substrings are rendered dynamically.
- **Decision:** Never use `dangerouslySetInnerHTML`. Build highlight spans as structured React nodes. Enforce WCAG 2.2 AA basics (semantic HTML, explicit labels, visible focus rings, live region announcements, text + icon status indicators).
- **Alternatives considered:** Regex HTML string injection.
- **Rationale:** Eliminates XSS vectors and ensures screen-reader and keyboard usability from the start.
- **Trade-offs:** Highlight mapping helper must handle normalized ranges carefully.
- **Consequences:** Safe, accessible rendering across all browsers.

## ADR-007: Portable Preprocessing, Strict Validation & Shared Config Trade-off

- **Context:** Checkpoint 1 architectural audit identified Node 20.11+ coupling (`import.meta.filename`), a `Date.parse('2023-02-31')` calendar rollover gap, missing integer enforcement on `paid_up_capital_inr`, unused hardcoded `CompanyStatus` union, OS-dependent `localeCompare` sorting, raw-only `old_name` collision metrics, and `tsc -b` with `noEmit: true`.
- **Decision:**
  1. Use `fileURLToPath(import.meta.url)` for cross-version Node portability.
  2. Enforce UTC calendar round-trip validation on ISO dates, `/^\d+$/` + `Number.isSafeInteger` on capital, warning-only CIN state-code checks, and code-unit deterministic sorting.
  3. Remove hardcoded `CompanyStatus` literal union; keep `status: string` derived dynamically.
  4. Track both raw (30) and suffix-normalized (53) `old_name` collisions and normalized duplicate names (138) in `dataset-meta.json`.
  5. Use `tsc --noEmit` in `build` instead of `tsc -b` (no project references exist).
- **Alternatives considered:** Splitting into separate `tsconfig.app.json` and `tsconfig.node.json` files.
- **Rationale:** Keeping one strict `tsconfig.json` avoids unnecessary config duplication for a small two-day project; architectural boundary discipline (`src/lib/search/` uses zero React/DOM/Node imports) is enforced via review and Vitest isolation.
- **Trade-offs:** TypeScript alone will not prevent an accidental `node:*` import inside `src/` until/unless split.
- **Consequences:** Stronger dataset integrity guarantees, reproducible output across OSes/Node versions, and accurate collision metrics feeding Phase 2 ranking design.
