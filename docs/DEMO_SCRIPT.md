# Two-Minute Demonstration Script — FileSure Company Search

Uses real examples from `data/companies.csv` (fictional sample dataset of 600 companies).

| Time | Section | Action & Talking Point |
|---|---|---|
| **0:00–0:15** | Problem statement | Open the initial welcome screen. Mention that CAs, lawyers, and compliance professionals rarely type a company name exactly as registered — and 132 exact names repeat across up to 5 distinct entities in this dataset. |
| **0:15–0:28** | Exact company search | Click **`Manthan Logistics`**. Point out multiple distinct entities sharing the same name (`Shared name · 5 entities`), separated immediately by CIN, state, incorporation date, status badge (icon + text), and paid-up capital (`₹`). |
| **0:28–0:42** | Misspelled search | Click **`Chnadika Textiles`**. Point out the transposition typo is caught automatically via Damerau-Levenshtein matching and labeled clearly as `Similar name`. |
| **0:42–0:56** | Former-name search | Click **`Everline Foods Pvt Ltd`**. Point out it surfaces **`Quillon Agro India Private Limited`** with an indigo `Exact former name match` badge and highlighted `Formerly known as:` callout (also note suffix-normalized current names outrank the 53 colliding former names). |
| **0:56–1:10** | Company-number search | Click **`U63241UP2023PTC100000`**. Show Tier-1 `Exact company number` match, click **`Copy`** to demonstrate accessible `Copied` feedback, and refresh the page to show URL state restoration. |
| **1:10–1:24** | State & status filtering | Keep the UP CIN and change `State` to **`Gujarat`**. Show the filtered-out recovery message (`Matching companies are hidden by filters`) and one-click **`Clear filters to see 1`**. Then clear search and filter `State = Maharashtra` + `Status = Active`. |
| **1:24–1:36** | No-results recovery | Search **`Bluepeak Trading Mumbai`**. Show honest zero-results heading, conservative clickable **`Did you mean: Bluepeak`** chip, and shorter-query guidance. Briefly show `@@@` (invalid punctuation state). |
| **1:36–1:46** | Mobile responsiveness | Resize to `390px` / `320px`. Highlight clean header, readable 2-column metadata grid (`State` + `Incorporated`), CIN wrapping, and zero horizontal scrolling. |
| **1:46–2:00** | Architecture & evidence | Briefly mention pure client-side React + TS strict + Vite SPA, isolated `src/lib/search/` hybrid engine (IDF + Damerau-Levenshtein + bounded Fuse.js), 50 unit/integration tests + Playwright E2E, `100.0%` Top-5 / `0.0%` FP benchmark (`docs/SEARCH_QUALITY.md`), and honest steering history (`docs/AI_STEERING.md`). |
