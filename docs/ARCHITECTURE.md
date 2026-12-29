# Architecture Overview — FileSure Company Search

Client-side company search architecture designed for 600 fictional Indian company records with zero runtime backend, database, or external API dependencies.

```mermaid
flowchart TD
    CSV["data/companies.csv (Immutable Source, 600 rows)"]
    Prep["scripts/prepare-data.ts (Papa Parse + Validation)"]
    JSON["src/data/companies.json"]
    Meta["src/data/dataset-meta.json"]

    subgraph Runtime["Client-Side Browser Runtime (React 19 + TS Strict + Vite)"]
        App["App.tsx + Components (layout / search / filters / company / feedback / ui)"]
        Hook["useCompanySearch.ts (Debounce 120ms, Pagination, URL Sync)"]
        subgraph Engine["Pure Search Engine (src/lib/search/) — Zero React/DOM/Node"]
            Norm["normalize.ts (NFKC, Punct, Legal Suffixes, CIN)"]
            Idx["build-index.ts (Exact Maps, Dynamic IDF, Fuse.js)"]
            Sim["similarity.ts (Damerau-Levenshtein, Token Alignment)"]
            Rank["rank.ts (Tiers 1–11, Precision Pruning, Tie-Breaking)"]
            Filt["filters.ts (Dynamic State & Status Validation)"]
            Sug["suggestions.ts (Conservative Recovery)"]
        end
    end

    CSV --> Prep
    Prep --> JSON
    Prep --> Meta
    JSON --> Idx
    Meta --> App
    App <--> Hook
    Hook --> Norm
    Norm --> Idx
    Idx --> Sim
    Sim --> Rank
    Rank --> Filt
    Filt --> Hook
    Filt --> Sug
    Sug --> Hook
    Hook --> App
```

## Layer Separation

1. **Raw Dataset (`data/companies.csv`):** Preserved unmodified (SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`).
2. **Data Ingestion & Validation (`scripts/prepare-data.ts`):** Build-time deterministic preprocessing with Papa Parse, BOM stripping, whitespace cleanup, UTC calendar date validation, integer capital check, CIN regex + state/year consistency warnings, duplicate-ID guard, and locale-independent sorting.
3. **Domain Types (`src/types/company.ts`):** Exact 7-column schema (`company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`) with no fabricated fields or hardcoded status unions.
4. **Search Engine (`src/lib/search/`):** Pure TypeScript modules initialized once per dataset lifecycle (module-level singleton in `useCompanySearch.ts`). Zero React, DOM, or Node imports; independently tested and benchmarked.
5. **UI & Presentation (`src/components/`, `src/hooks/`, `src/utils/`):** Accessible WCAG 2.2 AA React UI with safe text-node highlighting (`HighlightText.tsx`, zero `dangerouslySetInnerHTML`), dynamic facet filtering before pagination, URL synchronization (`q`, `state`, `status`, `sort`) with `replaceState`/`pushState`/`popstate`.
6. **Tests & Quality (`tests/`, `scripts/benchmark-search.ts`):** Vitest unit & React Testing Library integration suites, Playwright desktop/mobile E2E tests, and reproducible Mulberry32-seeded search benchmark.
