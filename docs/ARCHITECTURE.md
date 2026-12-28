# Architecture Overview — FileSure Company Search

Client-side company search architecture designed for 600 fictional Indian company records with zero runtime backend or external API dependencies.

```mermaid
flowchart TD
    CSV["data/companies.csv (Immutable Source, 600 rows)"]
    Prep["scripts/prepare-data.ts (Papa Parse + Validation)"]
    JSON["src/data/companies.json"]
    Meta["src/data/dataset-meta.json"]

    subgraph Runtime["Client-Side Browser Runtime (React + TS Strict + Vite)"]
        UI["UI Layer (src/components/ & src/App.tsx)"]
        State["URL & Search State (q, state, status, sort)"]
        subgraph Engine["Pure Search Engine (src/lib/search/) — Phase 2"]
            Norm["normalize.ts"]
            Idx["index.ts (Exact Maps + Fuse.js)"]
            Sim["similarity.ts (Damerau-Levenshtein)"]
            Rank["rank.ts (Deterministic Hybrid Scoring)"]
            Filt["filters.ts (State & Status)"]
            Sug["suggestions.ts (Conservative Recovery)"]
        end
    end

    CSV --> Prep
    Prep --> JSON
    Prep --> Meta
    JSON --> Idx
    Meta --> UI
    UI <--> State
    State --> Norm
    Norm --> Idx
    Idx --> Sim
    Sim --> Rank
    Rank --> Filt
    Filt --> UI
    Filt --> Sug
    Sug --> UI
```

## Layer Separation

1. **Raw Dataset (`data/companies.csv`):** Preserved unmodified (SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`). Root copy `companies.csv` also preserved untouched.
2. **Data Ingestion & Validation (`scripts/prepare-data.ts`):** Build-time deterministic preprocessing with Papa Parse, BOM stripping, whitespace cleanup, CIN regex & year consistency checks, duplicate-ID guard, and derived filter metadata generation.
3. **Domain Types (`src/types/company.ts`):** Exact 7-column schema (`company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`) with zero fabricated fields.
4. **Search Engine (`src/lib/search/` — Phase 2):** Independent pure TypeScript modules initialized once per dataset lifecycle. Zero React imports, independently testable and benchmarkable.
5. **Presentation (`src/components/`, `src/App.tsx` — Phase 3/4):** Accessible React UI rendering text nodes safely (no `dangerouslySetInnerHTML`) with URL query synchronization.
6. **Tests & Benchmark (`tests/`, `scripts/benchmark-search.ts`):** Vitest unit/integration tests, Playwright E2E (Phase 5), and reproducible search quality benchmark (Phase 2).
