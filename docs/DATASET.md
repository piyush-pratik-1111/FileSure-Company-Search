# Dataset Documentation — FileSure Company Search

## Source & Provenance

- **Original dataset URL (from assignment brief):** `https://careers.filesure.in/public/data/companies.csv`
- **Local source file:** `data/companies.csv` (copied unchanged from workspace `companies.csv`)
- **Note on acquisition:** `companies.csv` was already present in the workspace root prior to Phase 0 execution (timestamp `2026-12-28 22:56`). It was copied byte-for-byte to `data/companies.csv` without modification.
- **File size:** 61,117 bytes
- **SHA-256 checksum:** `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`
- **Encoding & line endings:** UTF-8 (no BOM), LF line endings (601 lines = 1 header + 600 data rows)
- **Quoting:** 0 lines contain double-quote characters; parser still uses full RFC 4180 handling via Papa Parse.

## Exact Schema (7 Columns)

| Column                | Type in JSON     | Nullable | Description                                                              |
| --------------------- | ---------------- | -------- | ------------------------------------------------------------------------ |
| `company_number`      | `string`         | No       | Unique 21-character Indian CIN (`^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$`) |
| `name`                | `string`         | No       | Registered legal company name                                            |
| `old_name`            | `string \| null` | Yes      | Former registered company name (`null` when empty in CSV)                |
| `state`               | `string`         | No       | State / union territory of registration                                  |
| `incorporated`        | `string`         | No       | Incorporation date in ISO `YYYY-MM-DD` format                            |
| `status`              | `string`         | No       | Company registry status                                                  |
| `paid_up_capital_inr` | `number`         | No       | Paid-up capital in Indian Rupees (integer)                               |

No columns were invented or removed from the source CSV.

## Record Counts & Distributions

- **Total records:** 600 (100% preserved)
- **Missing values:** `old_name` is empty on 510 records and populated on 90 records. All other 6 columns have 0 missing values.
- **Duplicate `company_number` values:** 0 (all 600 CINs are unique).
- **CIN structure:**
  - Listing prefix: `U` (Unlisted) for all 600 records
  - Entity type codes: `PTC` (Private Company: **506**), `PLC` (Public Company: **94**)
  - State codes match the `state` column on 600/600 records (0 mismatches)
  - Incorporation year in CIN (`company_number.slice(8, 12)`) matches `incorporated.slice(0, 4)` on 600/600 records (0 mismatches)

### States (10)

| State         | Code | Count |
| ------------- | ---- | ----: |
| Delhi         | DL   |    70 |
| Uttar Pradesh | UP   |    70 |
| Gujarat       | GJ   |    67 |
| Rajasthan     | RJ   |    65 |
| Karnataka     | KA   |    62 |
| Maharashtra   | MH   |    60 |
| West Bengal   | WB   |    57 |
| Kerala        | KL   |    52 |
| Tamil Nadu    | TN   |    52 |
| Telangana     | TG   |    45 |

### Statuses (4)

| Status            | Count |
| ----------------- | ----: |
| Active            |   339 |
| Amalgamated       |    91 |
| Strike Off        |    85 |
| Under Liquidation |    85 |

### Incorporation Date & Capital Ranges

- **Incorporation date:** `1985-01-05` to `2024-12-17` (0 malformed dates)
- **Paid-up capital (INR):** `200,000` (₹2 lakh) to `49,900,000` (₹4.99 crore) (0 non-numeric values)

## Key Data Quality & Search Findings

1. **Duplicate registered names (132 exact / 138 normalized):**
   - Multiple distinct legal entities share the exact same `name` (e.g., `Manthan Logistics Private Limited` × 5, `Kaveriya Trading Private Limited` × 5, `Devgiri Chemicals Private Limited` × 5, `Vasundhra Chemicals Private Limited` × 5).
   - After normalizing `(India)` ↔ `India` and legal suffixes, unique current names drop from **424 → 417** and duplicate groups rise from **132 → 138**.
   - **Implication:** Deduplication must use `company_number`, never `name`. Result cards must display `company_number`, `state`, `incorporated`, `status`, and `paid_up_capital_inr` so users can tell identical companies apart.

2. **Former names (`old_name`) formatting:**
   - 90 records have a single `old_name` (0 multi-value delimiters such as `;`, `|`, `/`, or `,`).
   - 35 of those 90 use the abbreviated suffix `Pvt Ltd`, 42 use `Private Limited`, and 13 use `Limited`.
   - 4 raw `old_name` values repeat (`Lotusfield Healthcare Pvt Ltd`, `Indrayani Healthcare Private Limited`, `Rangoliya Steels Private Limited`, `Aarohan Foods Pvt Ltd`). After suffix normalization, **5 groups** repeat (`Rangoliya Steels Private Limited` × 3, `Harbourly Electricals Private Limited` × 2, `Indrayani Healthcare Private Limited` × 2, `Lotusfield Healthcare Private Limited` × 2, `Aarohan Foods Private Limited` × 2).
   - 0 records have `old_name === name` (exact or normalized).

3. **Former-name / current-name collisions (30 raw / 53 suffix-normalized):**
   - 30 records have a raw case-insensitive `old_name` matching another company's current `name`.
   - **23 additional collisions** appear once `Pvt Ltd` → `Private Limited` and `(India)` → `India` are normalized (**53 total**, e.g., `U11134TN2000PTC130551` — `Westbrooke Textiles Private Limited` has `old_name` = `Quillon Packaging Pvt Ltd`).
   - Ignoring `India` produces **64** collisions.
   - **Implication:** Exact and suffix-normalized current-name matches must outrank former-name matches, while both remain surfaced with clear match explanations.

4. **Punctuation & suffix variants:**
   - Across all 690 name strings (`name` + `old_name`), the only punctuation characters are `(` and `)`.
   - 20 current names use `(India)` in parentheses (e.g., `Girnar Infra (India) Limited`), while others use `India` without parentheses.
   - No ampersands (`&`), hyphens, slashes, commas, non-ASCII characters, or leading/trailing/repeated whitespace anomalies were found.

5. **Compact combinatorial vocabulary:**
   - Only **43 unique whitespace tokens** appear across all 690 name strings (**25 brand stems × 12 sectors** + optional `India`/`(India)` + legal suffix).
   - **Ranking risk:** Generic Fuse.js matching over a tiny shared vocabulary risks returning high-noise matches when only sector/suffix tokens overlap. Phase 2 must weight brand-stem/distinctive tokens and query coverage heavily.

## Preprocessing & Integrity Verification

`npm run prepare:data` runs `scripts/prepare-data.ts`:

- Reads `data/companies.csv` as UTF-8, strips BOM if present.
- Parses with Papa Parse (`header: true`, `skipEmptyLines: true`, strings preserved).
- Validates every row against the observed 7-column schema (non-empty strings, CIN regex, ISO date, valid finite capital number, state/CIN consistency reporting).
- Preserves `company_number` as string and converts empty `old_name` to `null`.
- Detects duplicate `company_number` values (fails build if found, ensuring no silent discard or collision).
- Outputs deterministically sorted JSON (`src/data/companies.json`) and summary metadata (`src/data/dataset-meta.json`) containing record count, derived filter options, and source SHA-256 checksum.
- Reports counts and validation findings to stdout.
