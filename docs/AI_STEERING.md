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
- **Human feedback or decision:** *Pending — waiting for Human Review Checkpoint 1.*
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
- **Related Git commit:** Two initial commits created upon completing Phase 1 (see `git log --oneline`).
