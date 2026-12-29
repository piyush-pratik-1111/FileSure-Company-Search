# Search Quality & Benchmark Report — FileSure Company Search

Reproducible via:

```powershell
npm run benchmark
```

Implemented in [scripts/benchmark-search.ts](file:///c:/Users/user/Desktop/FileSure/scripts/benchmark-search.ts) against the pre-built index over all 600 companies in [src/data/companies.json](file:///c:/Users/user/Desktop/FileSure/src/data/companies.json).

---

## 1. Hybrid Architecture & Ranking Methodology

The search engine lives in `src/lib/search/` (zero React/DOM/Node dependencies) and combines exact lookup maps, dynamic IDF-weighted token alignment, optimal string alignment (Damerau-Levenshtein) edit distance, and bounded Fuse.js fuzzy candidate retrieval:

| Tier | Match Type | Explanation Shown | Notes |
|---:|---|---|---|
| 1 | `exact_cin` | Exact company number | Normalized uppercase, separators stripped; undisputed top rank |
| 2 | `exact_name` | Exact registered name | Case/whitespace-insensitive exact current name |
| 3 | `normalized_name` | Registered name match (normalized) | `Pvt Ltd`/`Pvt. Ltd.`/`Private Ltd` → `Private Limited`; `(India)` → `India` |
| 4 | `exact_old_name` | Exact former name match | Case/whitespace-insensitive exact former name |
| 5 | `normalized_old_name` | Former name match (normalized) | Suffix/punctuation-normalized former name |
| 6 | `prefix_cin` / `fuzzy_cin` | Matching prefix/suffix or similar CIN | Prefix/suffix ≥ 5 chars; typo dist ≤ 2 only for ≥ 15-char CIN queries, flagged approximate |
| 7 | `core_exact` | Exact core name match | Matches all non-suffix tokens identically (order-independent) or compact merged string |
| 8 | `strong_prefix` / `multi_token` | Name prefix / all terms matched | Exact or prefix coverage on meaningful tokens |
| 9 | `partial` | Partial name match | Substring match (≥ 3 chars) |
| 10 | `fuzzy_high` | Similar name / former name | All meaningful tokens match within conservative length-scaled edit distance |
| 11 | `fuzzy_low` / `partial` | Similar / partial name | Requires matching the highest-IDF query token + weighted coverage ≥ 0.62 |

**Key invariants:**
- Active status **never** receives a ranking bonus over inactive companies.
- Ties break deterministically by score, field priority (`company_number` > `name` > `old_name`), then ascending `company_number` (code-unit order).
- All 132 exact / 138 normalized duplicate company names remain distinct results keyed by `company_number`.
- Filters (`state`, `status`) execute **before** pagination; `unfilteredTotal` preserves pre-filter match count for UX recovery.

---

## 2. Dynamic IDF & Noise Rejection Thresholds

Because all 690 name strings draw from only **43 unique whitespace tokens** (25 brand stems × 12 sectors + modifiers + legal suffixes), static keyword matching or naive Fuse.js scoring creates severe false positives.

Thresholds selected without hardcoding any company words:
- **Dynamic smooth IDF:** `log((N + 1) / (df + 1)) + 1` computed at index build time so rare brand stems outweigh ubiquitous sector/India/suffix tokens.
- **Short query guard:** Length 1 matches strict word-start prefix only; length ≤ 2 disables fuzzy matching entirely.
- **Token edit-distance caps:** length ≤ 2 → `0`, 3–4 → `1`, 5–8 → `2`, ≥ 9 → `3` (transposition cost = `1`).
- **Distinctive-token guard:** Tier 10/11 fuzzy and partial fallbacks require matching the query's highest-IDF token (unknown brand tokens receive high default IDF `4.0`, rejecting `"Infosys Chemicals Private Limited"` even though `"Chemicals"` exists).
- **CIN guard:** Typo tolerance only runs on ≥ 15-char identifier-like queries with edit distance ≤ 2 and sets `isApproximate: true`.

---

## 3. Benchmark Design (Separate Tuning & Evaluation Splits)

- **PRNG:** Deterministic Mulberry32.
- **Tuning split:** Seed `20261228` — 305 queries (275 positive, 20 standard negative, 10 hard negative).
- **Evaluation split:** Seed `99117733` — 305 queries (275 positive, 20 standard negative, 10 hard negative).
- **Hard negatives:** Real-sounding unknown brands combined with known dataset sectors/suffixes (e.g., `"Tata Logistics Pvt Ltd"`, `"Flipkart Logistics Private Limited"`, `"Infosys Chemicals Private Limited"`).
- **Ambiguity handling:** Legitimate duplicate/equivalent names share expected CIN sets; exact `old_name` collisions intentionally expect current-name matches above former-name matches.

---

## 4. Measured Results (Evaluation Split — Seed `99117733`)

Run date: `2026-12-29` on Node `v24.15.0` (Windows).

| Category | Queries | Top-1 | Top-5 | MRR | FP Rate |
|---|---:|---:|---:|---:|---:|
| `exact_cin` | 30 | 100.0% | 100.0% | 1.000 | n/a |
| `cin_typo` | 20 | 100.0% | 100.0% | 1.000 | n/a |
| `exact_name` | 30 | 100.0% | 100.0% | 1.000 | n/a |
| `exact_old_name` | 20 | 45.0%* | 100.0% | 0.675 | n/a |
| `suffix_abbrev` | 25 | 100.0% | 100.0% | 1.000 | n/a |
| `paren_india` | 10 | 100.0% | 100.0% | 1.000 | n/a |
| `partial_name` | 25 | 100.0% | 100.0% | 1.000 | n/a |
| `reordered_tokens` | 20 | 100.0% | 100.0% | 1.000 | n/a |
| `typo_delete` | 20 | 100.0% | 100.0% | 1.000 | n/a |
| `typo_insert` | 20 | 100.0% | 100.0% | 1.000 | n/a |
| `typo_substitute` | 20 | 100.0% | 100.0% | 1.000 | n/a |
| `typo_transpose` | 20 | 100.0% | 100.0% | 1.000 | n/a |
| `old_name_typo` | 15 | 20.0%* | 100.0% | 0.508 | n/a |
| `negative` | 20 | n/a | n/a | n/a | 0.0% |
| `hard_negative` | 10 | n/a | n/a | n/a | 0.0% |
| **Overall positive** | **275** | **91.6%** | **100.0%** | **0.950** | **0.0%** |

\*Expected behavior: 53 of 90 `old_name` records collide with another company's suffix-normalized current `name`. By rule, exact/normalized current-name matches outrank colliding former-name matches, while 100.0% of former-name targets still appear within the Top-5.

**Tuning split (`seed 20261228`) summary:** 275 positive / 30 negative → Top-1 **90.9%**, Top-5 **100.0%**, MRR **0.944**, FP Rate **0.0%** (`0` missed Top-5, `0` false positives).

---

## 5. Before-and-After Optimization (Measured)

During Phase 2 probing, a 200-character pasted query hit `432.64 ms` because Fuse.js ran Bitap unconditionally on every query (including long strings and queries with exact lookup hits).

**Fix:** Bounded Fuse.js candidate retrieval in [rank.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/rank.ts) to run only when no exact/normalized lookup hit exists, `fuseQuery.length` is 4–36 chars, and `coreTokens.length <= 4`.

| Metric | Before | After | Change |
|---|---:|---:|---:|
| 200-char repeated paste probe | 432.64 ms | 29.62 ms | **−93.2% (14.6× faster)** |
| Tuning avg / p95 latency | 24.73 / 44.85 ms | 16.92 / 36.34 ms | **−31.6% / −19.0%** |
| Eval avg / p95 latency | 23.56 / 40.65 ms | 16.55 / 33.65 ms | **−29.8% / −17.2%** |
| `tests/unit/search.test.ts` runtime | 2,054 ms | 602 ms | **−70.7% (3.4× faster)** |
| Top-5 accuracy (eval) | 100.0% | 100.0% | Maintained |
| False-positive rate (eval, incl. hard negs) | 0.0% | 0.0% | Maintained |

---

## 6. Known Limitations & Potential Failure Cases

- **Full-word typos on very short (3–4 char) brand stems:** Only 1 edit is allowed (by design) to suppress noise; 2 edits on a 4-char word could miss or return suggestions instead.
- **No phonetic matching:** Soundex/Metaphone is not included (e.g., `"f"` vs `"ph"` in multi-edit queries); justified to avoid extra complexity and false positives on this dataset.
- **Broad fallback recall on single-word typos:** Queries like `"Bluepeak Logstics"` return 25 results (Tier 10 exact fuzzy match at #1, followed by Tier 11 `Bluepeak *` partial matches). Review at Checkpoint 2 whether to tighten Tier 11 fallback count.
- **Synthetic typo generation:** Benchmark mutations are single-character synthetic edits; real user typing errors may occasionally contain multiple simultaneous edits across several tokens.
- **Latency on Node `tsx`:** First query in a cold script includes JIT warmup (~58 ms on first probe line); steady-state average is ~16.5 ms (well below the 50 ms target).
