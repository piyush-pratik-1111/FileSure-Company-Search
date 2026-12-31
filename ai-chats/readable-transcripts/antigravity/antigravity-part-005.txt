                     "Content":  "import { readFileSync } from \u0027node:fs\u0027;\nimport { resolve } from \u0027node:path\u0027;\nimport type { CompanyRecord } from \u0027../src/types/company.ts\u0027;\nimport { createSearchEngine, normalizeName } from \u0027../src/lib/search/index.ts\u0027;\n\n/**\n * Deterministic PRNG (Mulberry32) so benchmark splits and typo generation are 100% reproducible.\n */\nfunction createRng(seed: number): () =\u003e number {\n  let state = seed \u003e\u003e\u003e 0;\n  return () =\u003e {\n    state = (state + 0x6d2b79f5) \u003e\u003e\u003e 0;\n    let t = Math.imul(state ^ (state \u003e\u003e\u003e 15), 1 | state);\n    t = (t + Math.imul(t ^ (t \u003e\u003e\u003e 7), 61 | t)) ^ t;\n    return ((t ^ (t \u003e\u003e\u003e 14)) \u003e\u003e\u003e 0) / 4294967296;\n  };\n}\n\ntype QueryCategory =\n  | \u0027exact_cin\u0027\n  | \u0027cin_typo\u0027\n  | \u0027exact_name\u0027\n  | \u0027exact_old_name\u0027\n  | \u0027suffix_abbrev\u0027\n  | \u0027paren_india\u0027\n  | \u0027partial_name\u0027\n  | \u0027reordered_tokens\u0027\n  | \u0027typo_delete\u0027\n  | \u0027typo_insert\u0027\n  | \u0027typo_substitute\u0027\n  | \u0027typo_transpose\u0027\n  | \u0027old_name_typo\u0027\n  | \u0027negative\u0027;\n\ninterface BenchmarkCase {\n  category: QueryCategory;\n  split: \u0027tuning\u0027 | \u0027eval\u0027;\n  query: string;\n  /** Valid acceptable CINs (accounts for legitimate duplicate/equivalent names). */\n  expectedCins: Set\u003cstring\u003e;\n  /** True when the expected target set has size === 1 (unambiguous top-1 check). */\n  unambiguous: boolean;\n}\n\nfunction mutateDelete(word: string, rng: () =\u003e number): string {\n  if (word.length \u003c 5) return word;\n  const idx = 1 + Math.floor(rng() * (word.length - 2));\n  return word.slice(0, idx) + word.slice(idx + 1);\n}\n\nfunction mutateInsert(word: string, rng: () =\u003e number): string {\n  if (word.length \u003c 4) return word;\n  const idx = 1 + Math.floor(rng() * (word.length - 2));\n  const chars = \u0027aeioulnrst\u0027;\n  const ch = chars[Math.floor(rng() * chars.length)] ?? \u0027e\u0027;\n  return word.slice(0, idx) + ch + word.slice(idx);\n}\n\nfunction mutateSubstitute(word: string, rng: () =\u003e number): string {\n  if (word.length \u003c 5) return word;\n  const idx = 1 + Math.floor(rng() * (word.length - 2));\n  const replacements: Record\u003cstring, string\u003e = {\n    a: \u0027e\u0027,\n    e: \u0027a\u0027,\n    i: \u0027e\u0027,\n    o: \u0027u\u0027,\n    u: \u0027o\u0027,\n    k: \u0027c\u0027,\n    c: \u0027k\u0027,\n    s: \u0027z\u0027,\n    n: \u0027m\u0027,\n    m: \u0027n\u0027,\n  };\n  const orig = word[idx]?.toLowerCase() ?? \u0027a\u0027;\n  const rep = replacements[orig] ?? (orig === \u0027x\u0027 ? \u0027y\u0027 : \u0027x\u0027);\n  return word.slice(0, idx) + rep + word.slice(idx + 1);\n}\n\nfunction mutateTranspose(word: string, rng: () =\u003e number): string {\n  if (word.length \u003c 5) return word;\n  const idx = 1 + Math.floor(rng() * (word.length - 3));\n  if (word[idx] === word[idx + 1]) return mutateSubstitute(word, rng);\n  return word.slice(0, idx) + word[idx + 1] + word[idx] + word.slice(idx + 2);\n}\n\nfunction mutateCin(cin: string, rng: () =\u003e number): string {\n  // Flip one digit in the trailing 6-digit sequence.\n  const idx = 15 + Math.floor(rng() * 6);\n  const digit = Number(cin[idx] ?? \u00270\u0027);\n  const next = String((digit + 1 + Math.floor(rng() * 8)) % 10);\n  return cin.slice(0, idx) + next + cin.slice(idx + 1);\n}\n\nfunction abbreviateSuffix(name: string): string {\n  return name.replace(/\\bPrivate Limited$/i, \u0027Pvt Ltd\u0027).replace(/\\bLimited$/i, \u0027Ltd\u0027);\n}\n\nfunction buildCases(records: CompanyRecord[], seed: number, split: \u0027tuning\u0027 | \u0027eval\u0027): BenchmarkCase[] {\n  const rng = createRng(seed);\n  const cases: BenchmarkCase[] = [];\n\n  // Map normalized current names and core names -\u003e set of CINs sharing that exact representation.\n  const byNormName = new Map\u003cstring, Set\u003cstring\u003e\u003e();\n  const byNormCore = new Map\u003cstring, Set\u003cstring\u003e\u003e();\n  const byNormOld = new Map\u003cstring, Set\u003cstring\u003e\u003e();\n  for (const r of records) {\n    const n = normalizeName(r.name);\n    const s1 = byNormName.get(n.normalized) ?? new Set\u003cstring\u003e();\n    s1.add(r.company_number);\n    byNormName.set(n.normalized, s1);\n\n    const s2 = byNormCore.get(n.core) ?? new Set\u003cstring\u003e();\n    s2.add(r.company_number);\n    byNormCore.set(n.core, s2);\n\n    if (r.old_name) {\n      const o = normalizeName(r.old_name);\n      const s3 = byNormOld.get(o.normalized) ?? new Set\u003cstring\u003e();\n      s3.add(r.company_number);\n      byNormOld.set(o.normalized, s3);\n    }\n  }\n\n  // Deterministic shuffled index order\n  const shuffled = [...records].sort(() =\u003e rng() - 0.5);\n  const sample = \u003cT\u003e(arr: T[], n: number): T[] =\u003e arr.slice(0, Math.min(n, arr.length));\n\n  // 1. Exact CIN (30)\n  for (const r of sample(shuffled, 30)) {\n    cases.push({\n      category: \u0027exact_cin\u0027,\n      split,\n      query: r.company_number,\n      expectedCins: new Set([r.company_number]),\n      unambiguous: true,\n    });\n  }\n\n  // 2. Single-digit CIN typo (20)\n  for (const r of sample(shuffled.slice(30), 20)) {\n    cases.push({\n      category: \u0027cin_typo\u0027,\n      split,\n      query: mutateCin(r.company_number, rng),\n      expectedCins: new Set([r.company_number]),\n      unambiguous: true,\n    });\n  }\n\n  // 3. Exact registered name (30)\n  for (const r of sample(shuffled.slice(50), 30)) {\n    const n = normalizeName(r.name);\n    const expected = byNormName.get(n.normalized) ?? new Set([r.company_number]);\n    cases.push({\n      category: \u0027exact_name\u0027,\n      split,\n      query: r.name,\n      expectedCins: expected,\n      unambiguous: expected.size === 1,\n    });\n  }\n\n  // 4. Exact former name (20) — accept either current owners or former owners with same normalized name\n  const withOld = shuffled.filter((r) =\u003e r.old_name !== null);\n  for (const r of sample(withOld, 20)) {\n    const o = normalizeName(r.old_name!);\n    const expected = new Set\u003cstring\u003e([\n      ...(byNormOld.get(o.normalized) ?? []),\n      ...(byNormName.get(o.normalized) ?? []),\n    ]);\n    // Note: if current name collides with old_name, top-1 should be a current name, so check inclusion in expected\n    cases.push({\n      category: \u0027exact_old_name\u0027,\n      split,\n      query: r.old_name!,\n      expectedCins: new Set([r.company_number]),\n      unambiguous: !byNormName.has(o.normalized) \u0026\u0026 expected.size === 1,\n    });\n  }\n\n  // 5. Abbreviated legal suffixes (25)\n  for (const r of sample(shuffled.slice(80), 25)) {\n    const n = normalizeName(r.name);\n    const expected = byNormName.get(n.normalized) ?? new Set([r.company_number]);\n    cases.push({\n      category: \u0027suffix_abbrev\u0027,\n      split,\n      query: abbreviateSuffix(r.name),\n      expectedCins: expected,\n      unambiguous: expected.size === 1,\n    });\n  }\n\n  // 6. Parenthetical (India) queried without parens (all up to 10 per split)\n  const parenRecords = shuffled.filter((r) =\u003e r.name.includes(\u0027(India)\u0027));\n  for (const r of sample(parenRecords, 10)) {\n    const n = normalizeName(r.name);\n    const expected = byNormName.get(n.normalized) ?? new Set([r.company_number]);\n    cases.push({\n      category: \u0027paren_india\u0027,\n      split,\n      query: r.name.replace(\u0027(India)\u0027, \u0027India\u0027),\n      expectedCins: expected,\n      unambiguous: expected.size === 1,\n    });\n  }\n\n  // 7. Partial core name (brand + sector without suffix) (25)\n  for (const r of sample(shuffled.slice(105), 25)) {\n    const n = normalizeName(r.name);\n    const parts = n.core.split(\u0027 \u0027).slice(0, 2);\n    const partial = parts.join(\u0027 \u0027);\n    const matching = new Set(\n      records\n        .filter((cand) =\u003e normalizeName(cand.name).core.startsWith(partial))\n        .map((cand) =\u003e cand.company_number),\n    );\n    cases.push({\n      category: \u0027partial_name\u0027,\n      split,\n      query: partial,\n      expectedCins: matching,\n      unambiguous: matching.size === 1,\n    });\n  }\n\n  // 8. Reordered core tokens (20)\n  for (const r of sample(shuffled.slice(130), 20)) {\n    const n = normalizeName(r.name);\n    const reordered = [...n.coreTokens].reverse().join(\u0027 \u0027);\n    const expected = byNormCore.get(n.core) ?? new Set([r.company_number]);\n    cases.push({\n      category: \u0027reordered_tokens\u0027,\n      split,\n      query: reordered,\n      expectedCins: expected,\n      unambiguous: expected.size === 1,\n    });\n  }\n\n  // 9–12. Single-character typos on core names (20 each = 80 typo queries per split)\n  const typoMutators: Array\u003c{ cat: QueryCategory; fn: (w: string, rng: () =\u003e number) =\u003e string; offset: number }\u003e = [\n    { cat: \u0027typo_delete\u0027, fn: mutateDelete, offset: 150 },\n    { cat: \u0027typo_insert\u0027, fn: mutateInsert, offset: 170 },\n    { cat: \u0027typo_substitute\u0027, fn: mutateSubstitute, offset: 190 },\n    { cat: \u0027typo_transpose\u0027, fn: mutateTranspose, offset: 210 },\n  ];\n\n  for (const { cat, fn, offset } of typoMutators) {\n    for (const r of sample(shuffled.slice(offset), 20)) {\n      const n = normalizeName(r.name);\n      const firstWord = n.coreTokens[0] ?? \u0027\u0027;\n      const mutatedFirst = fn(firstWord, rng);\n      const query = [mutatedFirst, ...n.coreTokens.slice(1)].join(\u0027 \u0027);\n      const expected = byNormCore.get(n.core) ?? new Set([r.company_number]);\n      cases.push({\n        category: cat,\n        split,\n        query,\n        expectedCins: expected,\n        unambiguous: expected.size === 1,\n      });\n    }\n  }\n\n  // 13. Former-name typos (15)\n  for (const r of sample(withOld.slice(20), 15)) {\n    const o = normalizeName(r.old_name!);\n    const firstWord = o.coreTokens[0] ?? \u0027\u0027;\n    const mutatedFirst = mutateDelete(firstWord, rng);\n    const query = [mutatedFirst, ...o.coreTokens.slice(1)].join(\u0027 \u0027);\n    cases.push({\n      category: \u0027old_name_typo\u0027,\n      split,\n      query,\n      expectedCins: new Set([r.company_number]),\n      unambiguous: false,\n    });\n  }\n\n  // 14. Unrelated negative queries (20 per split)\n  const negativePool =\n    split === \u0027tuning\u0027\n      ? [\n          \u0027zxqwvbnm\u0027,\n          \u0027qqqwwweee\u0027,\n          \u0027Tata Motors Limited\u0027,\n          \u0027Infosys Limited\u0027,\n          \u0027Reliance Industries\u0027,\n          \u0027Wipro Technologies\u0027,\n          \u0027HDFC Bank Limited\u0027,\n          \u0027Bharti Airtel\u0027,\n          \u0027Mahindra Group\u0027,\n          \u0027Bajaj Finserv\u0027,\n          \u0027asdfghjkl\u0027,\n          \u0027plmkoijnb\u0027,\n          \u0027xyzcorp global\u0027,\n          \u0027quantum nebula pvt ltd\u0027,\n          \u0027silverstone ventures\u0027,\n          \u0027meridian capital\u0027,\n          \u0027U99999ZZ2099PTC999999\u0027,\n          \u002799887766\u0027,\n          \u0027nonexistent company\u0027,\n          \u0027lorem ipsum dolor\u0027,\n        ]\n      : [\n          \u0027mnbvcxz\u0027,\n          \u0027pqrsssstuv\u0027,\n          \u0027ICICI Bank Limited\u0027,\n          \u0027Larsen Toubro\u0027,\n          \u0027Hindustan Unilever\u0027,\n          \u0027Asian Paints\u0027,\n          \u0027Sun Pharmaceutical\u0027,\n          \u0027Maruti Suzuki\u0027,\n          \u0027Adani Enterprises\u0027,\n          \u0027State Bank\u0027,\n          \u0027qwertyuiop\u0027,\n          \u0027lkjhgfdsa\u0027,\n          \u0027northstar holdings\u0027,\n          \u0027obsidian robotics\u0027,\n          \u0027emerald fintech\u0027,\n          \u0027aurora biosciences\u0027,\n          \u0027U88888XX2098PLC888888\u0027,\n          \u002777665544\u0027,\n          \u0027missing entity\u0027,\n          \u0027foobar baz\u0027,\n        ];\n\n  for (const neg of negativePool) {\n    cases.push({\n      category: \u0027negative\u0027,\n      split,\n      query: neg,\n      expectedCins: new Set(),\n      unambiguous: false,\n    });\n  }\n\n  return cases;\n}\n\ninterface MetricSummary {\n  total: number;\n  unambiguousCount: number;\n  top1Hits: number;\n  top5Hits: number;\n  rrSum: number;\n  negativeCount: number;\n  falsePositives: number;\n  latenciesMs: number[];\n}\n\nfunction percentile(sorted: number[], p: number): number {\n  if (sorted.length === 0) return 0;\n  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));\n  return sorted[idx] ?? 0;\n}\n\nfunction evaluate(cases: BenchmarkCase[], engine: ReturnType\u003ctypeof createSearchEngine\u003e) {\n  const byCategory = new Map\u003cQueryCategory, MetricSummary\u003e();\n  const overall: MetricSummary = {\n    total: 0,\n    unambiguousCount: 0,\n    top1Hits: 0,\n    top5Hits: 0,\n    rrSum: 0,\n    negativeCount: 0,\n    falsePositives: 0,\n    latenciesMs: [],\n  };\n  const failures: Array\u003c{ category: QueryCategory; query: string; expected: string[]; gotTop3: string[] }\u003e = [];\n\n  for (const tc of cases) {\n    const cat = byCategory.get(tc.category) ?? {\n      total: 0,\n      unambiguousCount: 0,\n      top1Hits: 0,\n      top5Hits: 0,\n      rrSum: 0,\n      negativeCount: 0,\n      falsePositives: 0,\n      latenciesMs: [],\n    };\n    byCategory.set(tc.category, cat);\n\n    const res = engine.search({ query: tc.query });\n    cat.total += 1;\n    overall.total += 1;\n    cat.latenciesMs.push(res.durationMs);\n    overall.latenciesMs.push(res.durationMs);\n\n    if (tc.category === \u0027negative\u0027) {\n      cat.negativeCount += 1;\n      overall.negativeCount += 1;\n      if (res.results.length \u003e 0) {\n        cat.falsePositives += 1;\n        overall.falsePositives += 1;\n        failures.push({\n          category: tc.category,\n          query: tc.query,\n          expected: [],\n          gotTop3: res.results.slice(0, 3).map((r) =\u003e `${r.company.name} (${r.match.type})`),\n        });\n      }\n      continue;\n    }\n\n    const rankIdx = res.results.findIndex((r) =\u003e tc.expectedCins.has(r.company.company_number));\n    const inTop1 = rankIdx === 0;\n    const inTop5 = rankIdx \u003e= 0 \u0026\u0026 rankIdx \u003c 5;\n    const rr = rankIdx \u003e= 0 ? 1 / (rankIdx + 1) : 0;\n\n    cat.rrSum += rr;\n    overall.rrSum += rr;\n    if (inTop5) {\n      cat.top5Hits += 1;\n      overall.top5Hits += 1;\n    }\n    if (tc.unambiguous) {\n      cat.unambiguousCount += 1;\n      overall.unambiguousCount += 1;\n      if (inTop1) {\n        cat.top1Hits += 1;\n        overall.top1Hits += 1;\n      }\n    } else if (inTop1) {\n      cat.top1Hits += 1;\n      overall.top1Hits += 1;\n    }\n\n    if (!inTop5) {\n      failures.push({\n        category: tc.category,\n        query: tc.query,\n        expected: [...tc.expectedCins].slice(0, 2),\n        gotTop3: res.results.slice(0, 3).map((r) =\u003e `${r.company.company_number}:${r.company.name} (${r.match.type})`),\n      });\n    }\n  }\n\n  return { byCategory, overall, failures };\n}\n\nfunction fmtPct(num: number, den: number): string {\n  if (den === 0) return \u0027n/a\u0027;\n  return `${((num / den) * 100).toFixed(1)}%`;\n}\n\nfunction printSplitReport(label: string, result: ReturnType\u003ctypeof evaluate\u003e): void {\n  const { byCategory, overall, failures } = result;\n  const positiveTotal = overall.total - overall.negativeCount;\n  const sortedLat = [...overall.latenciesMs].sort((a, b) =\u003e a - b);\n  const avgLat = sortedLat.reduce((a, b) =\u003e a + b, 0) / Math.max(1, sortedLat.length);\n  const p95Lat = percentile(sortedLat, 95);\n\n  console.log(`\\n=== ${label} (${overall.total} queries: ${positiveTotal} positive, ${overall.negativeCount} negative) ===`);\n  console.log(`Category         | Queries | Top-1   | Top-5   | MRR    | FP Rate`);\n  console.log(`-----------------+---------+---------+---------+--------+--------`);\n  for (const [cat, m] of byCategory.entries()) {\n    if (cat === \u0027negative\u0027) {\n      console.log(\n        `${cat.padEnd(16)} | ${String(m.total).padStart(7)} | n/a     | n/a     | n/a    | ${fmtPct(m.falsePositives, m.negativeCount).padStart(6)}`,\n      );\n    } else {\n      const mrr = m.total \u003e 0 ? (m.rrSum / m.total).toFixed(3) : \u0027n/a\u0027;\n      console.log(\n        `${cat.padEnd(16)} | ${String(m.total).padStart(7)} | ${fmtPct(m.top1Hits, m.total).padStart(7)} | ${fmtPct(m.top5Hits, m.total).padStart(7)} | ${mrr.padStart(6)} | n/a`,\n      );\n    }\n  }\n  console.log(`-----------------+---------+---------+---------+--------+--------`);\n  console.log(\n    `Overall positive | ${String(positiveTotal).padStart(7)} | ${fmtPct(overall.top1Hits, positiveTotal).padStart(7)} | ${fmtPct(overall.top5Hits, positiveTotal).padStart(7)} | ${(overall.rrSum / Math.max(1, positiveTotal)).toFixed(3).padStart(6)} | ${fmtPct(overall.falsePositives, overall.negativeCount).padStart(6)}`,\n  );\n  console.log(`Latency: avg ${avgLat.toFixed(2)} ms | p95 ${p95Lat.toFixed(2)} ms`);\n  console.log(`Failures (missed Top-5 or negative FP): ${failures.length}`);\n  if (failures.length \u003e 0) {\n    for (const f of failures.slice(0, 12)) {\n      console.log(`  [${f.category}] \"${f.query}\" -\u003e expected: ${f.expected.join(\u0027, \u0027) || \u0027NONE\u0027} | got: ${f.gotTop3.join(\u0027 | \u0027) || \u0027NONE\u0027}`);\n    }\n  }\n}\n\nfunction main(): void {\n  const companies = JSON.parse(\n    readFileSync(resolve(process.cwd(), \u0027src/data/companies.json\u0027), \u0027utf8\u0027),\n  ) as CompanyRecord[];\n  const engine = createSearchEngine(companies);\n\n  const tuningCases = buildCases(companies, 20261228, \u0027tuning\u0027);\n  const evalCases = buildCases(companies, 99117733, \u0027eval\u0027);\n\n  printSplitReport(\u0027TUNING SPLIT (seed 20261228)\u0027, evaluate(tuningCases, engine));\n  printSplitReport(\u0027EVALUATION SPLIT (seed 99117733)\u0027, evaluate(evalCases, engine));\n}\n\nmain();\n",
                     "Overwrite":  true,
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\scripts\\benchmark-search.ts"
                 }
    },
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\package.json",
                     "Replacement":  "    \"benchmark\": \"tsx scripts/benchmark-search.ts\"",
                     "Target":  "    \"benchmark\": \"echo \\\"Search benchmark will be implemented in Phase 2.\\\"\""
                 }
    }
]
```

---

## Step 119 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-28T17:43:35Z

### status

DONE

### content

Created At: 2026-12-28T23:13:35+05:30
Completed At: 2026-12-28T23:14:12+05:30
OK

---

## Step 120 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-28T17:43:52Z

### status

DONE

### content

Created At: 2026-12-28T23:13:52+05:30
Completed At: 2026-12-28T23:14:12+05:30
Created file.

---

## Step 121 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-28T17:44:12Z

### status

DONE

### content

Created At: 2026-12-28T23:14:12+05:30
Completed At: 2026-12-28T23:14:13+05:30
Created file.

---

## Step 122 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-28T17:44:12Z

### status

DONE

### content

Created At: 2026-12-28T23:14:12+05:30
Completed At: 2026-12-28T23:14:13+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\package.json starting at line 19 (+1/-1 lines).

---

## Step 123 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-28T17:44:13Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
10640
```

### cache_read_tokens

```json
116700
```

### output_tokens

```json
264
```

### tool_calls

```json
[
    {
        "name":  "update_steps",
        "args":  {
                     "steps":  [
                                   {
                                       "status":  "done",
                                       "title":  "Implement normalization, similarity, and filters"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Build search index, hybrid ranker, and suggestions"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Write comprehensive search engine unit tests"
                                   },
                                   {
                                       "status":  "in_progress",
                                       "title":  "Build and run reproducible search benchmark"
                                   },
                                   {
                                       "status":  "pending",
                                       "title":  "Document metrics and commit Phase 2"
                                   },
                                   {
                                       "status":  "pending",
                                       "title":  "Present Checkpoint 2 report and stop"
                                   }
                               ]
                 }
    },
    {
        "name":  "run_command",
        "args":  {
                     "CommandLine":  "npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run test:unit }; if ($LASTEXITCODE -eq 0) { npm run benchmark }",
                     "NotificationTimeoutSeconds":  60,
                     "WaitMsBeforeAsync":  10000,
                     "toolSummary":  "Run Phase 2 typecheck, lint, unit tests, and benchmark"
                 }
    }
]
```

---

## Step 124 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-28T17:44:18Z

### status

DONE

### content

Created At: 2026-12-28T23:14:18+05:30
Completed At: 2026-12-28T23:14:19+05:30
OK

---

## Step 125 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-28T17:44:19Z

### status

RUNNING

### content

Created At: 2026-12-28T23:14:19+05:30
Tool is running as a background task with task id: cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-125
Task Description: npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run test:unit }; if ($LASTEXITCODE -eq 0) { npm run benchmark }
Task logs are available at: file:///C:/Users/user/.gemini/antigravity/brain/cffd47b2-a3f5-4b95-9d06-715bcc90fca5/.system_generated/tasks/task-125.log
Log output:
npm notice run filesure-company-search@0.1.0 typecheck
npm notice run tsc --noEmit
npm notice run filesure-company-search@0.1.0 lint
npm notice run eslint .
npm notice run filesure-company-search@0.1.0 test:unit
npm notice run vitest run tests/unit


---

## Step 126 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-28T17:44:30Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
2548
```

### cache_read_tokens

```json
125291
```

### output_tokens

```json
63
```

### content

`typecheck` and `lint` passed cleanly. Running `test:unit` and the reproducible search benchmark (`npm run benchmark`).

---

## Step 127 - SYSTEM

**Type:** SYSTEM_MESSAGE
**Timestamp:** 2026-12-28T17:44:55Z

### status

DONE

### content

The following is a <SYSTEM_MESSAGE> not actually sent by the user. It is provided by the system as important information to pay attention to.

<SYSTEM_MESSAGE>
[Message] timestamp=2026-12-28T17:44:55Z sender=cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-125 priority=MESSAGE_PRIORITY_HIGH content=Task id "cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-125" finished with result:
Duration: 35s
Command exited with code 0.

Command output:
npm notice run filesure-company-search@0.1.0 typecheck
npm notice run tsc --noEmit
npm notice run filesure-company-search@0.1.0 lint
npm notice run eslint .
npm notice run filesure-company-search@0.1.0 test:unit
npm notice run vitest run tests/unit

 RUN  v3.2.7 C:/Users/user/Desktop/FileSure

 ✓ tests/unit/dataset.test.ts (9 tests) 132ms
 ✓ tests/unit/search.test.ts (27 tests) 2054ms
   ✓ filters, sorting, edge cases, and noise rejection > handles empty, whitespace-only, punctuation-only, and over-long queries safely  393ms

 Test Files  2 passed (2)
      Tests  36 passed (36)
   Start at  23:14:30
   Duration  7.65s (transform 854ms, setup 2.20s, collect 1.37s, tests 2.19s, environment 5.49s, prepare 354ms)

npm notice run filesure-company-search@0.1.0 benchmark
npm notice run tsx scripts/benchmark-search.ts

=== TUNING SPLIT (seed 20261228) (295 queries: 275 positive, 20 negative) ===
Category         | Queries | Top-1   | Top-5   | MRR    | FP Rate
-----------------+---------+---------+---------+--------+--------
exact_cin        |      30 |  100.0% |  100.0% |  1.000 | n/a
cin_typo         |      20 |  100.0% |  100.0% |  1.000 | n/a
exact_name       |      30 |  100.0% |  100.0% |  1.000 | n/a
exact_old_name   |      20 |   35.0% |  100.0% |  0.600 | n/a
suffix_abbrev    |      25 |  100.0% |  100.0% |  1.000 | n/a
paren_india      |      10 |  100.0% |  100.0% |  1.000 | n/a
partial_name     |      25 |  100.0% |  100.0% |  1.000 | n/a
reordered_tokens |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_delete      |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_insert      |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_substitute  |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_transpose   |      20 |  100.0% |  100.0% |  1.000 | n/a
old_name_typo    |      15 |   20.0% |  100.0% |  0.500 | n/a
negative         |      20 | n/a     | n/a     | n/a    |   0.0%
-----------------+---------+---------+---------+--------+--------
Overall positive |     275 |   90.9% |  100.0% |  0.944 |   0.0%
Latency: avg 24.73 ms | p95 44.85 ms
Failures (missed Top-5 or negative FP): 0

=== EVALUATION SPLIT (seed 99117733) (295 queries: 275 positive, 20 negative) ===
Category         | Queries | Top-1   | Top-5   | MRR    | FP Rate
-----------------+---------+---------+---------+--------+--------
exact_cin        |      30 |  100.0% |  100.0% |  1.000 | n/a
cin_typo         |      20 |  100.0% |  100.0% |  1.000 | n/a
exact_name       |      30 |  100.0% |  100.0% |  1.000 | n/a
exact_old_name   |      20 |   45.0% |  100.0% |  0.675 | n/a
suffix_abbrev    |      25 |  100.0% |  100.0% |  1.000 | n/a
paren_india      |      10 |  100.0% |  100.0% |  1.000 | n/a
partial_name     |      25 |  100.0% |  100.0% |  1.000 | n/a
reordered_tokens |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_delete      |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_insert      |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_substitute  |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_transpose   |      20 |  100.0% |  100.0% |  1.000 | n/a
old_name_typo    |      15 |   20.0% |  100.0% |  0.508 | n/a
negative         |      20 | n/a     | n/a     | n/a    |   0.0%
-----------------+---------+---------+---------+--------+--------
Overall positive |     275 |   91.6% |  100.0% |  0.950 |   0.0%
Latency: avg 23.56 ms | p95 40.65 ms
Failures (missed Top-5 or negative FP): 0

Log: file:///C:/Users/user/.gemini/antigravity/brain/cffd47b2-a3f5-4b95-9d06-715bcc90fca5/.system_generated/tasks/task-125.log
</SYSTEM_MESSAGE>

---

## Step 128 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-28T17:44:55Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
3939
```

### cache_read_tokens

```json
125790
```

### output_tokens

```json
987
```

### thinking

Initial benchmark metrics reveal perfect accuracy, recording full Top-5 performance across evaluation splits and zero false positives on negative queries. Latency metrics register a promising average of 23 milliseconds per query, validating both precision and efficiency constraints.

Fuzzy matching executes unnecessarily on queries already resolved via constant-time lookups, and long input strings significantly degrade search speed via string-matching overheads. Limiting fuzzy execution lengths resolves performance degradation on lengthy inputs. Lower top-1 metrics on legacy names stem from valid collision constraints where current-name matches correctly outrank former-name duplicates, while robust top-5 retention confirms ranking integrity. Harder negative queries featuring mixed brand-sector tokens require validation to confirm distinctive-token guards effectively filter false positives.



### tool_calls

```json
[
    {
        "name":  "run_command",
        "args":  {
                     "CommandLine":  "npx tsx -e \"\nimport companies from \u0027./src/data/companies.json\u0027;\nimport { createSearchEngine } from \u0027./src/lib/search/index.ts\u0027;\nconst engine = createSearchEngine(companies);\nconst tests = [\n  \u0027Infosys Chemicals Private Limited\u0027,\n  \u0027Tata Logistics Pvt Ltd\u0027,\n  \u0027Reliance Trading Limited\u0027,\n  \u0027Manthan Logistics Private Limited\u0027.repeat(6).slice(0, 200),\n  \u0027Bluepeak Logstics\u0027,\n  \u0027Mnthan Trding Pvt Ltd\u0027,\n  \u0027Sahyadriya Helthcare\u0027,\n  \u0027Tarangini Chemicls India\u0027,\n  \u0027Quilon Agro\u0027,\n  \u0027Quillon Agor\u0027,\n];\nfor (const q of tests) {\n  const r = engine.search({ query: q });\n  console.log(JSON.stringify({ q: q.slice(0, 45), count: r.results.length, ms: Number(r.durationMs.toFixed(2)), top: r.results[0]?.company.name, type: r.results[0]?.match.type, tier: r.results[0]?.match.tier }));\n}\n\"",
                     "WaitMsBeforeAsync":  10000,
                     "toolSummary":  "Probe hard negatives, multi-word typos, and 200-char latency"
                 }
    }
]
```

---

## Step 129 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-28T17:45:03Z

### status

RUNNING

### content

Created At: 2026-12-28T23:15:03+05:30
Tool is running as a background task with task id: cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-129
Task Description: npx tsx -e "
import companies from './src/data/companies.json';
import { createSearchEngine } from './src/lib/search/index.ts';
const engine = createSearchEngine(companies);
const tests = [
  'Infosys Chemicals Private Limited',
  'Tata Logistics Pvt Ltd',
  'Reliance Trading Limited',
  'Manthan Logistics Private Limited'.repeat(6).slice(0, 200),
  'Bluepeak Logstics',
  'Mnthan Trding Pvt Ltd',
  'Sahyadriya Helthcare',
  'Tarangini Chemicls India',
  'Quilon Agro',
  'Quillon Agor',
];
for (const q of tests) {
  const r = engine.search({ query: q });
  console.log(JSON.stringify({ q: q.slice(0, 45), count: r.results.length, ms: Number(r.durationMs.toFixed(2)), top: r.results[0]?.company.name, type: r.results[0]?.match.type, tier: r.results[0]?.match.tier }));
}
"
Task logs are available at: file:///C:/Users/user/.gemini/antigravity/brain/cffd47b2-a3f5-4b95-9d06-715bcc90fca5/.system_generated/tasks/task-129.log
Log output:
<truncated 3 lines>
a/companies.json';
npm notice run import { createSearchEngine } from './src/lib/search/index.ts';
npm notice run const engine = createSearchEngine(companies);
npm notice run const tests = [
npm notice run   'Infosys Chemicals Private Limited',
npm notice run   'Tata Logistics Pvt Ltd',
npm notice run   'Reliance Trading Limited',
npm notice run   'Manthan Logistics Private Limited'.repeat(6).slice(0, 200),
npm notice run   'Bluepeak Logstics',
npm notice run   'Mnthan Trding Pvt Ltd',
npm notice run   'Sahyadriya Helthcare',
npm notice run   'Tarangini Chemicls India',
npm notice run   'Quilon Agro',
npm notice run   'Quillon Agor',
npm notice run ];
npm notice run for (const q of tests) {
npm notice run   const r = engine.search({ query: q });
npm notice run   console.log(JSON.stringify({ q: q.slice(0, 45), count: r.results.length, ms: Number(r.durationMs.toFixed(2)), top: r.results[0]?.company.name, type: r.results[0]?.match.type, tier: r.results[0]?.match.tier }));
npm notice run }


---

## Step 130 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-28T17:45:13Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
3486
```

### cache_read_tokens

```json
127680
```

### output_tokens

```json
43
```

### content

Probing hard negative queries (unknown brand + known sector words), multi-word typos, and 200-char query latency.

---

## Step 131 - SYSTEM

**Type:** SYSTEM_MESSAGE
**Timestamp:** 2026-12-29T04:05:54Z

### status

DONE

### content

The following is a <SYSTEM_MESSAGE> not actually sent by the user. It is provided by the system as important information to pay attention to.

<SYSTEM_MESSAGE>
[Message] timestamp=2026-12-29T04:05:52Z sender=system priority=MESSAGE_PRIORITY_NORMAL content=[Notice] All your background tasks have been stopped due to server restart. Interrupted subagents are being resumed automatically and may report back on their own. Please resume your work and restart tasks as needed.
</SYSTEM_MESSAGE>

---

## Step 132 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:05:55Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
131341
```

### cache_read_tokens

```json
0
```

### output_tokens

```json
668
```

### tool_calls

```json
[
    {
        "name":  "write_file",
        "args":  {
                     "Content":  "import { readFileSync } from \u0027node:fs\u0027;\nimport { resolve } from \u0027node:path\u0027;\nimport type { CompanyRecord } from \u0027C:/Users/user/Desktop/FileSure/src/types/company.ts\u0027;\nimport { createSearchEngine } from \u0027C:/Users/user/Desktop/FileSure/src/lib/search/index.ts\u0027;\n\nconst companies = JSON.parse(\n  readFileSync(resolve(\u0027C:/Users/user/Desktop/FileSure/src/data/companies.json\u0027), \u0027utf8\u0027),\n) as CompanyRecord[];\nconst engine = createSearchEngine(companies);\n\nconst tests = [\n  \u0027Infosys Chemicals Private Limited\u0027,\n  \u0027Tata Logistics Pvt Ltd\u0027,\n  \u0027Reliance Trading Limited\u0027,\n  \u0027Wipro Foods India Private Limited\u0027,\n  \u0027Amazon Software Private Limited\u0027,\n  \u0027Manthan Logistics Private Limited\u0027.repeat(6).slice(0, 200),\n  \u0027Bluepeak Logstics\u0027,\n  \u0027Mnthan Trding Pvt Ltd\u0027,\n  \u0027Sahyadriya Helthcare\u0027,\n  \u0027Tarangini Chemicls India\u0027,\n  \u0027Quilon Agro\u0027,\n  \u0027Quillon Agor\u0027,\n  \u0027Everlne Fods\u0027,\n  \u0027Girnar Inf (Inda)\u0027,\n  \u0027Chandika\u0027,\n  \u0027Chemicals\u0027,\n];\n\nfor (const q of tests) {\n  const r = engine.search({ query: q });\n  console.log(\n    JSON.stringify({\n      q: q.slice(0, 42),\n      count: r.results.length,\n      ms: Number(r.durationMs.toFixed(2)),\n      top: r.results[0]?.company.name,\n      type: r.results[0]?.match.type,\n      tier: r.results[0]?.match.tier,\n    }),\n  );\n}\n",
                     "Overwrite":  true,
                     "Path":  "C:\\Users\\user\\.gemini\\antigravity\\brain\\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\\scratch\\probe.ts"
                 }
    },
    {
        "name":  "run_command",
        "args":  {
                     "CommandLine":  "npx tsx C:\\Users\\user\\.gemini\\antigravity\\brain\\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\\scratch\\probe.ts",
                     "WaitMsBeforeAsync":  10000,
                     "toolSummary":  "Run hard-negative and latency probe"
                 }
    }
]
```

---

## Step 133 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:06:02Z

### status

DONE

### content

Created At: 2026-12-29T09:36:02+05:30
Completed At: 2026-12-29T09:36:03+05:30
Created file.

---

## Step 134 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:06:02Z

### status

RUNNING

### content

Created At: 2026-12-29T09:36:02+05:30
Tool is running as a background task with task id: cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-134
Task Description: npx tsx C:\Users\user\.gemini\antigravity\brain\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\scratch\probe.ts
Task logs are available at: file:///C:/Users/user/.gemini/antigravity/brain/cffd47b2-a3f5-4b95-9d06-715bcc90fca5/.system_generated/tasks/task-134.log

---

## Step 135 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:06:14Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
2871
```

### cache_read_tokens

```json
129292
```

### output_tokens

```json
35
```

### content

Running the hard-negative, multi-word typo, and 200-char query latency probe.

---

## Step 136 - SYSTEM

**Type:** SYSTEM_MESSAGE
**Timestamp:** 2026-12-29T04:06:25Z

### status

DONE

### content

The following is a <SYSTEM_MESSAGE> not actually sent by the user. It is provided by the system as important information to pay attention to.

<SYSTEM_MESSAGE>
[Message] timestamp=2026-12-29T04:06:25Z sender=cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-134 priority=MESSAGE_PRIORITY_HIGH content=Task id "cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-134" finished with result:
Duration: 22s
Command exited with code 0.

Command output:
npm notice run filesure-company-search@0.1.0 npx
npm notice run tsx C:\Users\user\.gemini\antigravity\brain\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\scratch\probe.ts
{"q":"Infosys Chemicals Private Limited","count":0,"ms":100.32}
{"q":"Tata Logistics Pvt Ltd","count":0,"ms":45.69}
{"q":"Reliance Trading Limited","count":0,"ms":51.2}
{"q":"Wipro Foods India Private Limited","count":0,"ms":57.81}
{"q":"Amazon Software Private Limited","count":0,"ms":68.09}
{"q":"Manthan Logistics Private LimitedManthan L","count":0,"ms":432.64}
{"q":"Bluepeak Logstics","count":25,"ms":61.93,"top":"Bluepeak Logistics India Private Limited","type":"fuzzy_high","tier":10}
{"q":"Mnthan Trding Pvt Ltd","count":3,"ms":44.79,"top":"Manthan Trading Private Limited","type":"fuzzy_high","tier":10}
{"q":"Sahyadriya Helthcare","count":24,"ms":76.52,"top":"Sahyadriya Healthcare Private Limited","type":"fuzzy_high","tier":10}
{"q":"Tarangini Chemicls India","count":10,"ms":74.35,"top":"Tarangini Chemicals (India) Private Limited","type":"fuzzy_high","tier":10}
{"q":"Quilon Agro","count":5,"ms":28.48,"top":"Quillon Agro Private Limited","type":"fuzzy_high","tier":10}
{"q":"Quillon Agor","count":5,"ms":41.42,"top":"Quillon Agro Private Limited","type":"fuzzy_high","tier":10}
{"q":"Everlne Fods","count":1,"ms":36.15,"top":"Quillon Agro India Private Limited","type":"fuzzy_high","tier":10}
{"q":"Girnar Inf (Inda)","count":11,"ms":47.83,"top":"Girnar Infra (India) Limited","type":"fuzzy_high","tier":10}
{"q":"Chandika","count":20,"ms":26.17,"top":"Chandika Agro Private Limited","type":"strong_prefix","tier":8}
{"q":"Chemicals","count":70,"ms":32.81,"top":"Quillon Chemicals Private Limited","type":"multi_token","tier":8}

Log: file:///C:/Users/user/.gemini/antigravity/brain/cffd47b2-a3f5-4b95-9d06-715bcc90fca5/.system_generated/tasks/task-134.log
</SYSTEM_MESSAGE>

---

## Step 137 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:06:25Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
2964
```

### cache_read_tokens

```json
130114
```

### output_tokens

```json
2584
```

### thinking

IDF-weighted distinctive-token guard successfully blocks all five hard negatives, returning zero matches. Multi-word typo variants correctly surface the target entity at rank one, validating the matching logic.

Anomalous ranking behavior reveals that `Bluepeak Logistics India Private Limited` outranks `Bluepeak Logistics Private Limited`, questioning token-count assumptions. Performance profiling exposes a severe latency bottleneck reaching 432 milliseconds for lengthy queries due to unconstrained fuzzy matching overhead. Bypassing the heavy fuzzy search engine in favor of the existing high-speed exact and normalized token evaluation pipeline should dramatically accelerate execution times.



### tool_calls

```json
[
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\src\\lib\\search\\rank.ts",
                     "Replacement":  "  // Step 2: Fast Fuse.js candidate set for fuzzy rescue only when the query is bounded\n  // (Fuse.js Bitap degrades sharply on very long strings \u003e 40 chars / 200-char pastes)\n  // and exact/normalized/core lookup maps haven\u0027t already matched cleanly.\n  const hasStrongExactHit =\n    index.byExactName.has(queryNorm.exactLower) ||\n    index.byNormalizedName.has(queryNorm.normalized) ||\n    index.byExactOldName.has(queryNorm.exactLower) ||\n    index.byNormalizedOldName.has(queryNorm.normalized);\n\n  const fuseHits = new Set\u003cstring\u003e();\n  const fuseQuery = queryNorm.core || queryNorm.normalized;\n  if (\n    !idLike \u0026\u0026\n    !hasStrongExactHit \u0026\u0026\n    fuseQuery.length \u003e= 4 \u0026\u0026\n    fuseQuery.length \u003c= 36 \u0026\u0026\n    queryNorm.coreTokens.length \u003c= 4\n  ) {\n    const rawFuse = index.fuse.search(fuseQuery, { limit: 40 });\n    for (const hit of rawFuse) {\n      if (hit.score !== undefined \u0026\u0026 hit.score \u003c= 0.42) {\n        fuseHits.add(hit.item.cin);\n      }\n    }\n  }",
                     "Target":  "  // Step 2: Fast Fuse.js candidate set for fuzzy rescue.\n  const fuseHits = new Set\u003cstring\u003e();\n  if (!idLike \u0026\u0026 queryNorm.normalized.length \u003e= 4) {\n    const rawFuse = index.fuse.search(queryNorm.core || queryNorm.normalized, { limit: 40 });\n    for (const hit of rawFuse) {\n      if (hit.score !== undefined \u0026\u0026 hit.score \u003c= 0.42) {\n        fuseHits.add(hit.item.cin);\n      }\n    }\n  }"
                 }
    },
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\scripts\\benchmark-search.ts",
                     "Replacement":  "  | \u0027old_name_typo\u0027\n  | \u0027negative\u0027\n  | \u0027hard_negative\u0027;",
                     "Target":  "  | \u0027old_name_typo\u0027\n  | \u0027negative\u0027;"
                 }
    },
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\scripts\\benchmark-search.ts",
                     "Replacement":  "  for (const neg of negativePool) {\n    cases.push({\n      category: \u0027negative\u0027,\n      split,\n      query: neg,\n      expectedCins: new Set(),\n      unambiguous: false,\n    });\n  }\n\n  // 15. Hard negative queries: real-sounding UNKNOWN brand paired with KNOWN sector + suffix (10 per split)\n  const hardNegatives =\n    split === \u0027tuning\u0027\n      ? [\n          \u0027Infosys Chemicals Private Limited\u0027,\n          \u0027Tata Logistics Pvt Ltd\u0027,\n          \u0027Reliance Trading Limited\u0027,\n          \u0027Wipro Foods India Private Limited\u0027,\n          \u0027Amazon Software Private Limited\u0027,\n          \u0027Google Healthcare Private Limited\u0027,\n          \u0027Microsoft Steels Limited\u0027,\n          \u0027Zomato Packaging Pvt Ltd\u0027,\n          \u0027Swiggy Agro Private Limited\u0027,\n          \u0027Paytm Textiles India Limited\u0027,\n        ]\n      : [\n          \u0027Flipkart Logistics Private Limited\u0027,\n          \u0027Ola Electricals Pvt Ltd\u0027,\n          \u0027Uber Infra Limited\u0027,\n          \u0027Netflix Foods Private Limited\u0027,\n          \u0027Apple Chemicals India Private Limited\u0027,\n          \u0027Nvidia Software Private Limited\u0027,\n          \u0027Oracle Healthcare Limited\u0027,\n          \u0027Adobe Packaging Pvt Ltd\u0027,\n          \u0027Stripe Trading Private Limited\u0027,\n          \u0027Airbnb Textiles India Limited\u0027,\n        ];\n\n  for (const hneg of hardNegatives) {\n    cases.push({\n      category: \u0027hard_negative\u0027,\n      split,\n      query: hneg,\n      expectedCins: new Set(),\n      unambiguous: false,\n    });\n  }\n\n  return cases;",
                     "Target":  "  for (const neg of negativePool) {\n    cases.push({\n      category: \u0027negative\u0027,\n      split,\n      query: neg,\n      expectedCins: new Set(),\n      unambiguous: false,\n    });\n  }\n\n  return cases;"
                 }
    },
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\scripts\\benchmark-search.ts",
                     "Replacement":  "    if (tc.category === \u0027negative\u0027 || tc.category === \u0027hard_negative\u0027) {\n      cat.negativeCount += 1;\n      overall.negativeCount += 1;\n      if (res.results.length \u003e 0) {\n        cat.falsePositives += 1;\n        overall.falsePositives += 1;\n        failures.push({\n          category: tc.category,\n          query: tc.query,\n          expected: [],\n          gotTop3: res.results.slice(0, 3).map((r) =\u003e `${r.company.name} (${r.match.type})`),\n        });\n      }\n      continue;\n    }",
                     "Target":  "    if (tc.category === \u0027negative\u0027) {\n      cat.negativeCount += 1;\n      overall.negativeCount += 1;\n      if (res.results.length \u003e 0) {\n        cat.falsePositives += 1;\n        overall.falsePositives += 1;\n        failures.push({\n          category: tc.category,\n          query: tc.query,\n          expected: [],\n          gotTop3: res.results.slice(0, 3).map((r) =\u003e `${r.company.name} (${r.match.type})`),\n        });\n      }\n      continue;\n    }"
                 }
    },
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\scripts\\benchmark-search.ts",
                     "Replacement":  "  for (const [cat, m] of byCategory.entries()) {\n    if (cat === \u0027negative\u0027 || cat === \u0027hard_negative\u0027) {\n      console.log(\n        `${cat.padEnd(16)} | ${String(m.total).padStart(7)} | n/a     | n/a     | n/a    | ${fmtPct(m.falsePositives, m.negativeCount).padStart(6)}`,\n      );\n    } else {",
                     "Target":  "  for (const [cat, m] of byCategory.entries()) {\n    if (cat === \u0027negative\u0027) {\n      console.log(\n        `${cat.padEnd(16)} | ${String(m.total).padStart(7)} | n/a     | n/a     | n/a    | ${fmtPct(m.falsePositives, m.negativeCount).padStart(6)}`,\n      );\n    } else {"
                 }
    }
]
```

---

## Step 138 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:06:34Z

### status

DONE

### content

Created At: 2026-12-29T09:36:34+05:30
Completed At: 2026-12-29T09:36:38+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\src\lib\search\rank.ts starting at line 505 (+18/-3 lines).

---

## Step 139 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:06:35Z

### status

DONE

### content

Created At: 2026-12-29T09:36:35+05:30
Completed At: 2026-12-29T09:36:39+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\scripts\benchmark-search.ts starting at line 32 (+2/-1 lines).

---

## Step 140 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:06:36Z

### status

DONE

### content

Created At: 2026-12-29T09:36:36+05:30
Completed At: 2026-12-29T09:36:39+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\scripts\benchmark-search.ts starting at line 330 (+38/-0 lines).

---

## Step 141 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:06:37Z

### status

DONE

### content

Created At: 2026-12-29T09:36:37+05:30
Completed At: 2026-12-29T09:36:39+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\scripts\benchmark-search.ts starting at line 431 (+1/-1 lines).

---

## Step 142 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:06:38Z

### status

DONE

### content

Created At: 2026-12-29T09:36:38+05:30
Completed At: 2026-12-29T09:36:40+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\scripts\benchmark-search.ts starting at line 498 (+1/-1 lines).

---

## Step 143 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:06:40Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
2854
```

### cache_read_tokens

```json
133079
```

### output_tokens

```json
206
```

### tool_calls

```json
[
    {
        "name":  "run_command",
        "args":  {
                     "CommandLine":  "npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run test:unit }; if ($LASTEXITCODE -eq 0) { npm run benchmark }; if ($LASTEXITCODE -eq 0) { npx tsx C:\\Users\\user\\.gemini\\antigravity\\brain\\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\\scratch\\probe.ts }",
                     "NotificationTimeoutSeconds":  60,
                     "WaitMsBeforeAsync":  10000,
                     "toolSummary":  "Verify optimization and re-run benchmark and probe"
                 }
    }
]
```

---

## Step 144 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:06:44Z

### status

RUNNING

### content

Created At: 2026-12-29T09:36:44+05:30
Tool is running as a background task with task id: cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-144
Task Description: npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run test:unit }; if ($LASTEXITCODE -eq 0) { npm run benchmark }; if ($LASTEXITCODE -eq 0) { npx tsx C:\Users\user\.gemini\antigravity\brain\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\scratch\probe.ts }
Task logs are available at: file:///C:/Users/user/.gemini/antigravity/brain/cffd47b2-a3f5-4b95-9d06-715bcc90fca5/.system_generated/tasks/task-144.log
Log output:
npm notice run filesure-company-search@0.1.0 typecheck
npm notice run tsc --noEmit
npm notice run filesure-company-search@0.1.0 lint
npm notice run eslint .


---

## Step 145 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:06:58Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
2443
```

### cache_read_tokens

```json
133884
```

### output_tokens

```json
59
```

### content

Re-running `typecheck`, `lint`, `test:unit`, `npm run benchmark` (now including 20 hard-negative queries per run), and the latency probe to measure before-and-after performance.

---

## Step 146 - SYSTEM

**Type:** SYSTEM_MESSAGE
**Timestamp:** 2026-12-29T04:07:28Z

### status

DONE

### content

The following is a <SYSTEM_MESSAGE> not actually sent by the user. It is provided by the system as important information to pay attention to.

<SYSTEM_MESSAGE>
[Message] timestamp=2026-12-29T04:07:28Z sender=cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-144 priority=MESSAGE_PRIORITY_HIGH content=Task id "cffd47b2-a3f5-4b95-9d06-715bcc90fca5/task-144" finished with result:
Duration: 41s
Command exited with code 0.

Command output:
npm notice run filesure-company-search@0.1.0 typecheck
npm notice run tsc --noEmit
npm notice run filesure-company-search@0.1.0 lint
npm notice run eslint .
npm notice run filesure-company-search@0.1.0 test:unit
npm notice run vitest run tests/unit

 RUN  v3.2.7 C:/Users/user/Desktop/FileSure

 ✓ tests/unit/dataset.test.ts (9 tests) 41ms
 ✓ tests/unit/search.test.ts (27 tests) 602ms

 Test Files  2 passed (2)
      Tests  36 passed (36)
   Start at  09:37:07
   Duration  6.35s (transform 371ms, setup 1.61s, collect 515ms, tests 644ms, environment 6.85s, prepare 1.33s)

npm notice run filesure-company-search@0.1.0 benchmark
npm notice run tsx scripts/benchmark-search.ts

=== TUNING SPLIT (seed 20261228) (305 queries: 275 positive, 30 negative) ===
Category         | Queries | Top-1   | Top-5   | MRR    | FP Rate
-----------------+---------+---------+---------+--------+--------
exact_cin        |      30 |  100.0% |  100.0% |  1.000 | n/a
cin_typo         |      20 |  100.0% |  100.0% |  1.000 | n/a
exact_name       |      30 |  100.0% |  100.0% |  1.000 | n/a
exact_old_name   |      20 |   35.0% |  100.0% |  0.600 | n/a
suffix_abbrev    |      25 |  100.0% |  100.0% |  1.000 | n/a
paren_india      |      10 |  100.0% |  100.0% |  1.000 | n/a
partial_name     |      25 |  100.0% |  100.0% |  1.000 | n/a
reordered_tokens |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_delete      |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_insert      |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_substitute  |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_transpose   |      20 |  100.0% |  100.0% |  1.000 | n/a
old_name_typo    |      15 |   20.0% |  100.0% |  0.500 | n/a
negative         |      20 | n/a     | n/a     | n/a    |   0.0%
hard_negative    |      10 | n/a     | n/a     | n/a    |   0.0%
-----------------+---------+---------+---------+--------+--------
Overall positive |     275 |   90.9% |  100.0% |  0.944 |   0.0%
Latency: avg 16.92 ms | p95 36.34 ms
Failures (missed Top-5 or negative FP): 0

=== EVALUATION SPLIT (seed 99117733) (305 queries: 275 positive, 30 negative) ===
Category         | Queries | Top-1   | Top-5   | MRR    | FP Rate
-----------------+---------+---------+---------+--------+--------
exact_cin        |      30 |  100.0% |  100.0% |  1.000 | n/a
cin_typo         |      20 |  100.0% |  100.0% |  1.000 | n/a
exact_name       |      30 |  100.0% |  100.0% |  1.000 | n/a
exact_old_name   |      20 |   45.0% |  100.0% |  0.675 | n/a
suffix_abbrev    |      25 |  100.0% |  100.0% |  1.000 | n/a
paren_india      |      10 |  100.0% |  100.0% |  1.000 | n/a
partial_name     |      25 |  100.0% |  100.0% |  1.000 | n/a
reordered_tokens |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_delete      |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_insert      |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_substitute  |      20 |  100.0% |  100.0% |  1.000 | n/a
typo_transpose   |      20 |  100.0% |  100.0% |  1.000 | n/a
old_name_typo    |      15 |   20.0% |  100.0% |  0.508 | n/a
negative         |      20 | n/a     | n/a     | n/a    |   0.0%
hard_negative    |      10 | n/a     | n/a     | n/a    |   0.0%
-----------------+---------+---------+---------+--------+--------
Overall positive |     275 |   91.6% |  100.0% |  0.950 |   0.0%
Latency: avg 16.55 ms | p95 33.65 ms
Failures (missed Top-5 or negative FP): 0
npm notice run filesure-company-search@0.1.0 npx
npm notice run tsx C:\Users\user\.gemini\antigravity\brain\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\scratch\probe.ts
{"q":"Infosys Chemicals Private Limited","count":0,"ms":58.12}
{"q":"Tata Logistics Pvt Ltd","count":0,"ms":24.73}
{"q":"Reliance Trading Limited","count":0,"ms":22.63}
{"q":"Wipro Foods India Private Limited","count":0,"ms":27.47}
{"q":"Amazon Software Private Limited","count":0,"ms":23.9}
{"q":"Manthan Logistics Private LimitedManthan L","count":0,"ms":29.62}
{"q":"Bluepeak Logstics","count":25,"ms":28.92,"top":"Bluepeak Logistics India Private Limited","type":"fuzzy_high","tier":10}
{"q":"Mnthan Trding Pvt Ltd","count":3,"ms":15.25,"top":"Manthan Trading Private Limited","type":"fuzzy_high","tier":10}
{"q":"Sahyadriya Helthcare","count":24,"ms":25.32,"top":"Sahyadriya Healthcare Private Limited","type":"fuzzy_high","tier":10}
{"q":"Tarangini Chemicls India","count":10,"ms":36.73,"top":"Tarangini Chemicals (India) Private Limited","type":"fuzzy_high","tier":10}
{"q":"Quilon Agro","count":5,"ms":17.56,"top":"Quillon Agro Private Limited","type":"fuzzy_high","tier":10}
{"q":"Quillon Agor","count":5,"ms":28.37,"top":"Quillon Agro Private Limited","type":"fuzzy_high","tier":10}
{"q":"Everlne Fods","count":1,"ms":22.42,"top":"Quillon Agro India Private Limited","type":"fuzzy_high","tier":10}
{"q":"Girnar Inf (Inda)","count":11,"ms":23.87,"top":"Girnar Infra (India) Limited","type":"fuzzy_high","tier":10}
{"q":"Chandika","count":20,"ms":15.79,"top":"Chandika Agro Private Limited","type":"strong_prefix","tier":8}
{"q":"Chemicals","count":70,"ms":15.02,"top":"Quillon Chemicals Private Limited","type":"multi_token","tier":8}

Log: file:///C:/Users/user/.gemini/antigravity/brain/cffd47b2-a3f5-4b95-9d06-715bcc90fca5/.system_generated/tasks/task-144.log
</SYSTEM_MESSAGE>

---

## Step 147 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:07:28Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
2533
```

### cache_read_tokens

```json
136325
```

### output_tokens

```json
5096
```

### thinking

Measured benchmark metrics confirm substantial performance gains across all test suites, reducing pasted query latency nearly fifteenfold and test execution time by over three times. These results validate the optimization strategy, showing consistent latency improvements in both tuning and evaluation phases.



### tool_calls

```json
[
    {
        "name":  "update_steps",
        "args":  {
                     "steps":  [
                                   {
                                       "status":  "done",
                                       "title":  "Implement normalization, similarity, and filters"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Build search index, hybrid ranker, and suggestions"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Write comprehensive search engine unit tests"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Build and run reproducible search benchmark"
                                   },
                                   {
                                       "status":  "in_progress",
                                       "title":  "Document metrics and commit Phase 2"
                                   },
                                   {
                                       "status":  "pending",
                                       "title":  "Present Checkpoint 2 report and stop"
                                   }
                               ]
                 }
    },
    {
        "name":  "write_file",
        "args":  {
                     "Content":  "# Search Quality \u0026 Benchmark Report — FileSure Company Search\n\nReproducible via:\n\n```powershell\nnpm run benchmark\n```\n\nImplemented in [scripts/benchmark-search.ts](file:///c:/Users/user/Desktop/FileSure/scripts/benchmark-search.ts) against the pre-built index over all 600 companies in [src/data/companies.json](file:///c:/Users/user/Desktop/FileSure/src/data/companies.json).\n\n---\n\n## 1. Hybrid Architecture \u0026 Ranking Methodology\n\nThe search engine lives in `src/lib/search/` (zero React/DOM/Node dependencies) and combines exact lookup maps, dynamic IDF-weighted token alignment, optimal string alignment (Damerau-Levenshtein) edit distance, and bounded Fuse.js fuzzy candidate retrieval:\n\n| Tier | Match Type | Explanation Shown | Notes |\n|---:|---|---|---|\n| 1 | `exact_cin` | Exact company number | Normalized uppercase, separators stripped; undisputed top rank |\n| 2 | `exact_name` | Exact registered name | Case/whitespace-insensitive exact current name |\n| 3 | `normalized_name` | Registered name match (normalized) | `Pvt Ltd`/`Pvt. Ltd.`/`Private Ltd` → `Private Limited`; `(India)` → `India` |\n| 4 | `exact_old_name` | Exact former name match | Case/whitespace-insensitive exact former name |\n| 5 | `normalized_old_name` | Former name match (normalized) | Suffix/punctuation-normalized former name |\n| 6 | `prefix_cin` / `fuzzy_cin` | Matching prefix/suffix or similar CIN | Prefix/suffix ≥ 5 chars; typo dist ≤ 2 only for ≥ 15-char CIN queries, flagged approximate |\n| 7 | `core_exact` | Exact core name match | Matches all non-suffix tokens identically (order-independent) or compact merged string |\n| 8 | `strong_prefix` / `multi_token` | Name prefix / all terms matched | Exact or prefix coverage on meaningful tokens |\n| 9 | `partial` | Partial name match | Substring match (≥ 3 chars) |\n| 10 | `fuzzy_high` | Similar name / former name | All meaningful tokens match within conservative length-scaled edit distance |\n| 11 | `fuzzy_low` / `partial` | Similar / partial name | Requires matching the highest-IDF query token + weighted coverage ≥ 0.62 |\n\n**Key invariants:**\n- Active status **never** receives a ranking bonus over inactive companies.\n- Ties break deterministically by score, field priority (`company_number` \u003e `name` \u003e `old_name`), then ascending `company_number` (code-unit order).\n- All 132 exact / 138 normalized duplicate company names remain distinct results keyed by `company_number`.\n- Filters (`state`, `status`) execute **before** pagination; `unfilteredTotal` preserves pre-filter match count for UX recovery.\n\n---\n\n## 2. Dynamic IDF \u0026 Noise Rejection Thresholds\n\nBecause all 690 name strings draw from only **43 unique whitespace tokens** (25 brand stems × 12 sectors + modifiers + legal suffixes), static keyword matching or naive Fuse.js scoring creates severe false positives.\n\nThresholds selected without hardcoding any company words:\n- **Dynamic smooth IDF:** `log((N + 1) / (df + 1)) + 1` computed at index build time so rare brand stems outweigh ubiquitous sector/India/suffix tokens.\n- **Short query guard:** Length 1 matches strict word-start prefix only; length ≤ 2 disables fuzzy matching entirely.\n- **Token edit-distance caps:** length ≤ 2 → `0`, 3–4 → `1`, 5–8 → `2`, ≥ 9 → `3` (transposition cost = `1`).\n- **Distinctive-token guard:** Tier 10/11 fuzzy and partial fallbacks require matching the query\u0027s highest-IDF token (unknown brand tokens receive high default IDF `4.0`, rejecting `\"Infosys Chemicals Private Limited\"` even though `\"Chemicals\"` exists).\n- **CIN guard:** Typo tolerance only runs on ≥ 15-char identifier-like queries with edit distance ≤ 2 and sets `isApproximate: true`.\n\n---\n\n## 3. Benchmark Design (Separate Tuning \u0026 Evaluation Splits)\n\n- **PRNG:** Deterministic Mulberry32.\n- **Tuning split:** Seed `20261228` — 305 queries (275 positive, 20 standard negative, 10 hard negative).\n- **Evaluation split:** Seed `99117733` — 305 queries (275 positive, 20 standard negative, 10 hard negative).\n- **Hard negatives:** Real-sounding unknown brands combined with known dataset sectors/suffixes (e.g., `\"Tata Logistics Pvt Ltd\"`, `\"Flipkart Logistics Private Limited\"`, `\"Infosys Chemicals Private Limited\"`).\n- **Ambiguity handling:** Legitimate duplicate/equivalent names share expected CIN sets; exact `old_name` collisions intentionally expect current-name matches above former-name matches.\n\n---\n\n## 4. Measured Results (Evaluation Split — Seed `99117733`)\n\nRun date: `2026-12-29` on Node `v24.15.0` (Windows).\n\n| Category | Queries | Top-1 | Top-5 | MRR | FP Rate |\n|---|---:|---:|---:|---:|---:|\n| `exact_cin` | 30 | 100.0% | 100.0% | 1.000 | n/a |\n| `cin_typo` | 20 | 100.0% | 100.0% | 1.000 | n/a |\n| `exact_name` | 30 | 100.0% | 100.0% | 1.000 | n/a |\n| `exact_old_name` | 20 | 45.0%* | 100.0% | 0.675 | n/a |\n| `suffix_abbrev` | 25 | 100.0% | 100.0% | 1.000 | n/a |\n| `paren_india` | 10 | 100.0% | 100.0% | 1.000 | n/a |\n| `partial_name` | 25 | 100.0% | 100.0% | 1.000 | n/a |\n| `reordered_tokens` | 20 | 100.0% | 100.0% | 1.000 | n/a |\n| `typo_delete` | 20 | 100.0% | 100.0% | 1.000 | n/a |\n| `typo_insert` | 20 | 100.0% | 100.0% | 1.000 | n/a |\n| `typo_substitute` | 20 | 100.0% | 100.0% | 1.000 | n/a |\n| `typo_transpose` | 20 | 100.0% | 100.0% | 1.000 | n/a |\n| `old_name_typo` | 15 | 20.0%* | 100.0% | 0.508 | n/a |\n| `negative` | 20 | n/a | n/a | n/a | 0.0% |\n| `hard_negative` | 10 | n/a | n/a | n/a | 0.0% |\n| **Overall positive** | **275** | **91.6%** | **100.0%** | **0.950** | **0.0%** |\n\n\\*Expected behavior: 53 of 90 `old_name` records collide with another company\u0027s suffix-normalized current `name`. By rule, exact/normalized current-name matches outrank colliding former-name matches, while 100.0% of former-name targets still appear within the Top-5.\n\n**Tuning split (`seed 20261228`) summary:** 275 positive / 30 negative → Top-1 **90.9%**, Top-5 **100.0%**, MRR **0.944**, FP Rate **0.0%** (`0` missed Top-5, `0` false positives).\n\n---\n\n## 5. Before-and-After Optimization (Measured)\n\nDuring Phase 2 probing, a 200-character pasted query hit `432.64 ms` because Fuse.js ran Bitap unconditionally on every query (including long strings and queries with exact lookup hits).\n\n**Fix:** Bounded Fuse.js candidate retrieval in [rank.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/rank.ts) to run only when no exact/normalized lookup hit exists, `fuseQuery.length` is 4–36 chars, and `coreTokens.length \u003c= 4`.\n\n| Metric | Before | After | Change |\n|---|---:|---:|---:|\n| 200-char repeated paste probe | 432.64 ms | 29.62 ms | **−93.2% (14.6× faster)** |\n| Tuning avg / p95 latency | 24.73 / 44.85 ms | 16.92 / 36.34 ms | **−31.6% / −19.0%** |\n| Eval avg / p95 latency | 23.56 / 40.65 ms | 16.55 / 33.65 ms | **−29.8% / −17.2%** |\n| `tests/unit/search.test.ts` runtime | 2,054 ms | 602 ms | **−70.7% (3.4× faster)** |\n| Top-5 accuracy (eval) | 100.0% | 100.0% | Maintained |\n| False-positive rate (eval, incl. hard negs) | 0.0% | 0.0% | Maintained |\n\n---\n\n## 6. Known Limitations \u0026 Potential Failure Cases\n\n- **Full-word typos on very short (3–4 char) brand stems:** Only 1 edit is allowed (by design) to suppress noise; 2 edits on a 4-char word could miss or return suggestions instead.\n- **No phonetic matching:** Soundex/Metaphone is not included (e.g., `\"f\"` vs `\"ph\"` in multi-edit queries); justified to avoid extra complexity and false positives on this dataset.\n- **Broad fallback recall on single-word typos:** Queries like `\"Bluepeak Logstics\"` return 25 results (Tier 10 exact fuzzy match at #1, followed by Tier 11 `Bluepeak *` partial matches). Review at Checkpoint 2 whether to tighten Tier 11 fallback count.\n- **Synthetic typo generation:** Benchmark mutations are single-character synthetic edits; real user typing errors may occasionally contain multiple simultaneous edits across several tokens.\n- **Latency on Node `tsx`:** First query in a cold script includes JIT warmup (~58 ms on first probe line); steady-state average is ~16.5 ms (well below the 50 ms target).\n",
                     "Overwrite":  true,
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\docs\\SEARCH_QUALITY.md"
                 }
    },
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\PLAN.md",
                     "Replacement":  "| Phase 2 | Hybrid search engine \u0026 benchmark | Completed (awaiting review) | **Checkpoint 2 (STOPPED)** |",
                     "Target":  "| Phase 2 | Hybrid search engine \u0026 benchmark | In Progress | Checkpoint 2 |"
                 }
    },
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\PLAN.md",
                     "Replacement":  "## Phase 2 — Search Engine Implementation (Completed — Checkpoint 2)\n\n- [x] `src/lib/search/types.ts` — pure search types and `MAX_QUERY_LENGTH = 200`.\n- [x] `src/lib/search/normalize.ts` — case, whitespace, Unicode, punctuation (`(India)`/`India`), legal suffix equivalences, CIN detection.\n- [x] `src/lib/search/similarity.ts` — Damerau-Levenshtein edit distance \u0026 IDF-weighted token alignment.\n- [x] `src/lib/search/filters.ts` — state/status dynamic filtering \u0026 graceful URL validation.\n- [x] `src/lib/search/build-index.ts` — one-time Fuse.js + exact lookup maps + dynamic IDF builder.\n- [x] `src/lib/search/rank.ts` — hybrid deterministic + fuzzy ranking \u0026 explainability metadata.\n- [x] `src/lib/search/suggestions.ts` — conservative \"did you mean\" candidates.\n- [x] `src/lib/search/index.ts` — clean public API (`createSearchEngine`, `searchCompanies`).\n- [x] Unit tests (`tests/unit/search.test.ts` — 27 tests; 36 total unit tests passing).\n- [x] Reproducible benchmark (`scripts/benchmark-search.ts`) with tuning \u0026 evaluation splits and `docs/SEARCH_QUALITY.md`.\n- [x] Stop for **Human Review Checkpoint 2**.",
                     "Target":  "## Phase 2 — Search Engine Implementation (Pending)\n\n- [ ] `src/lib/search/normalize.ts` — case, whitespace, Unicode, punctuation (`(India)`/`India`), legal suffix equivalences.\n- [ ] `src/lib/search/similarity.ts` — Damerau-Levenshtein edit distance \u0026 token similarity helpers.\n- [ ] `src/lib/search/filters.ts` — state/status dynamic filtering \u0026 validation.\n- [ ] `src/lib/search/index.ts` — one-time Fuse.js + exact lookup maps builder.\n- [ ] `src/lib/search/rank.ts` — hybrid deterministic + fuzzy ranking \u0026 explainability metadata.\n- [ ] `src/lib/search/suggestions.ts` — conservative \"did you mean\" candidates.\n- [ ] Unit tests covering exact, former-name, CIN, partial, prefix, multi-token, reordered, typo, transposition, collision, duplicate-name, filter, and edge cases.\n- [ ] Reproducible benchmark (`scripts/benchmark-search.ts`) with tuning \u0026 evaluation splits and `docs/SEARCH_QUALITY.md`.\n- [ ] Stop for **Human Review Checkpoint 2**."
                 }
    },
    {
        "name":  "edit_file",
        "args":  {
                     "Path":  "c:\\Users\\user\\Desktop\\FileSure\\docs\\AI_STEERING.md",
                     "Replacement":  "- **Related Git commit:** `5aa60df`\n\n---\n\n## Entry 3 — Phase 2 Hybrid Search Engine \u0026 Benchmark\n\n- **Date and checkpoint:** 2026-12-29 — Preparing for **Checkpoint 2** (Search Quality \u0026 Ranking)\n- **User instruction:** `proceed` (authorized advancing past Checkpoint 1 into Phase 2).\n- **Problem or objective:** Build an isolated, pure-TypeScript hybrid search engine (`src/lib/search/`) covering exact CIN, exact/normalized current \u0026 former names, legal suffix \u0026 `(India)` equivalence, typos/transpositions, IDF-based noise rejection over the 43-token vocabulary, filters, deterministic ranking, explainable metadata, unit tests, and reproducible benchmark.\n- **AI-proposed solution:**\n  - Implemented 8 focused modules under `src/lib/search/` (`types.ts`, `normalize.ts`, `similarity.ts`, `filters.ts`, `build-index.ts`, `rank.ts`, `suggestions.ts`, `index.ts`) with zero React/DOM/Node imports.\n  - Used dynamic smooth IDF computed at index build time (no hardcoded brand/sector word lists) to prevent false positives on the compact 25×12 combinatorial vocabulary.\n  - Ranked suffix-normalized current names (Tier 3) above exact/normalized former names (Tiers 4–5) so all 53 colliding `old_name` entries (including the 23 hidden `Pvt Ltd` collisions found in Checkpoint 1) behave consistently.\n  - Never boosts `Active` companies above more relevant inactive companies; tie-breaks strictly by `company_number`.\n  - Built reproducible Mulberry32-seeded benchmark (`scripts/benchmark-search.ts`) with separate tuning (`seed 20261228`) and evaluation (`seed 99117733`) splits.\n- **Human feedback or decision:** *Pending — waiting for Human Review Checkpoint 2.*\n- **Issues discovered \u0026 fixed during Phase 2:**\n  - Latency probe revealed a 200-char pasted query took **`432.64 ms`** because Fuse.js ran Bitap unconditionally even on very long strings and exact lookup hits.\n  - Fixed by bounding Fuse.js execution to `4 \u003c= fuseQuery.length \u003c= 36`, `coreTokens.length \u003c= 4`, and skipping Fuse.js when exact/normalized maps already hit.\n  - Added 20 hard-negative benchmark queries (unknown real-world brands paired with known dataset sectors/suffixes, e.g. `\"Infosys Chemicals Private Limited\"`, `\"Tata Logistics Pvt Ltd\"`).\n- **Verification performed (automated):**\n  - `npm run typecheck`: exited 0.\n  - `npm run lint`: exited 0.\n  - `npm run test:unit`: **36/36 tests passed** (`dataset.test.ts`: 9, `search.test.ts`: 27; `search.test.ts` dropped `2,054 ms → 602 ms`).\n  - `npm run benchmark`:\n    - **Tuning (305 queries):** Top-1 `90.9%`, Top-5 `100.0%`, MRR `0.944`, FP `0.0%`, latency avg `16.92 ms` / p95 `36.34 ms` (down from `24.73 / 44.85 ms`).\n    - **Eval (305 queries):** Top-1 `91.6%`, Top-5 `100.0%`, MRR `0.950`, FP `0.0%`, latency avg `16.55 ms` / p95 `33.65 ms` (down from `23.56 / 40.65 ms`).\n    - **200-char paste probe:** `432.64 ms → 29.62 ms` (**14.6× faster**).\n- **Actual outcome:** Phase 2 complete with 100.0% Top-5 retrieval and 0.0% false positives across all standard and hard negative queries.\n- **Related Git commit:** Committed as `feat: implement hybrid company search engine` and `test: add search correctness tests and benchmark` (see `git log --oneline`).",
                     "Target":  "- **Related Git commit:** `5aa60df`"
                 }
    }
]
```

---

## Step 148 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:07:34Z

### status

DONE

### content

Created At: 2026-12-29T09:37:34+05:30
Completed At: 2026-12-29T09:37:50+05:30
OK

---

## Step 149 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:07:44Z

### status

DONE

### content

Created At: 2026-12-29T09:37:44+05:30
Completed At: 2026-12-29T09:37:50+05:30
Created file.

---

## Step 150 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:07:44Z

### status

DONE

### content

Created At: 2026-12-29T09:37:44+05:30
Completed At: 2026-12-29T09:37:51+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\PLAN.md starting at line 11 (+1/-1 lines).

---

## Step 151 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:07:46Z

### status

DONE

### content

Created At: 2026-12-29T09:37:46+05:30
Completed At: 2026-12-29T09:37:51+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\PLAN.md starting at line 37 (+13/-11 lines).

---

## Step 152 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:07:50Z

### status

DONE

### content

Created At: 2026-12-29T09:37:50+05:30
Completed At: 2026-12-29T09:37:51+05:30
Made 1 replacement in c:\Users\user\Desktop\FileSure\docs\AI_STEERING.md starting at line 61 (+29/-0 lines).

---

## Step 153 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:07:52Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
5288
```

### cache_read_tokens

```json
138859
```

### output_tokens

```json
238
```

### thinking

Splitting Phase 2 changes into two discrete milestone commits to isolate the search engine implementation from testing suites and documentation updates. Verifying repository state via commit history logs to confirm proper separation of concerns.



### tool_calls

```json
[
    {
        "name":  "run_command",
        "args":  {
                     "CommandLine":  "git add src/lib/search/; git commit -m \"feat: implement hybrid company search engine\"; git add package.json tests/unit/search.test.ts scripts/benchmark-search.ts docs/SEARCH_QUALITY.md PLAN.md docs/AI_STEERING.md; git commit -m \"test: add search correctness tests and benchmark\"; git log --oneline",
                     "WaitMsBeforeAsync":  10000,
                     "toolSummary":  "Create Phase 2 git commits"
                 }
    }
]
```

---

## Step 154 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:07:56Z

### status

DONE

### content

Created At: 2026-12-29T09:37:56+05:30
Completed At: 2026-12-29T09:37:58+05:30
Command exited with code 0.

Command output:
warning: in the working copy of 'src/lib/search/build-index.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/lib/search/filters.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/lib/search/index.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/lib/search/normalize.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/lib/search/rank.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/lib/search/similarity.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/lib/search/suggestions.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/lib/search/types.ts', LF will be replaced by CRLF the next time Git touches it
[main edaf111] feat: implement hybrid company search engine
 8 files changed, 1579 insertions(+)
 create mode 100644 src/lib/search/build-index.ts
 create mode 100644 src/lib/search/filters.ts
 create mode 100644 src/lib/search/index.ts
 create mode 100644 src/lib/search/normalize.ts
 create mode 100644 src/lib/search/rank.ts
 create mode 100644 src/lib/search/similarity.ts
 create mode 100644 src/lib/search/suggestions.ts
 create mode 100644 src/lib/search/types.ts
warning: in the working copy of 'PLAN.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/AI_STEERING.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'package.json', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/SEARCH_QUALITY.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'scripts/benchmark-search.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'tests/unit/search.test.ts', LF will be replaced by CRLF the next time Git touches it
[main f4f4abd] test: add search correctness tests and benchmark
 6 files changed, 998 insertions(+), 16 deletions(-)
 create mode 100644 docs/SEARCH_QUALITY.md
 create mode 100644 scripts/benchmark-search.ts
 create mode 100644 tests/unit/search.test.ts
f4f4abd test: add search correctness tests and benchmark
edaf111 feat: implement hybrid company search engine
5aa60df fix: harden dataset validation and document Checkpoint 1 audit
fcb197a feat: validate and preprocess official company dataset with Phase 1 foundation
a1496b9 chore: initialize project plan, agent contract, and architecture decisions


---

## Step 155 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:07:58Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
2277
```

### cache_read_tokens

```json
142926
```

### output_tokens

```json
171
```

### tool_calls

```json
[
    {
        "name":  "update_steps",
        "args":  {
                     "steps":  [
                                   {
                                       "status":  "done",
                                       "title":  "Implement normalization, similarity, and filters"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Build search index, hybrid ranker, and suggestions"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Write comprehensive search engine unit tests"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Build and run reproducible search benchmark"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Document metrics and commit Phase 2"
                                   },
                                   {
                                       "status":  "done",
                                       "title":  "Present Checkpoint 2 report and stop"
                                   }
                               ]
                 }
    }
]
```

---

## Step 156 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:08:01Z

### status

DONE

### content

Created At: 2026-12-29T09:38:01+05:30
Completed At: 2026-12-29T09:38:02+05:30
OK

---

## Step 157 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:08:02Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
2241
```

### cache_read_tokens

```json
143154
```

### output_tokens

```json
1909
```

### content

## HUMAN REVIEW CHECKPOINT 2 — Search Quality & Ranking

Phase 2 (Hybrid Search Engine, Unit Tests & Reproducible Benchmark) is complete. Stopping here for your review before starting Phase 3 (User Interface Implementation).

### 1. Completed Tasks
- Recorded Checkpoint 1 approval in [AI_STEERING.md](file:///c:/Users/user/Desktop/FileSure/docs/AI_STEERING.md) and updated [PLAN.md](file:///c:/Users/user/Desktop/FileSure/PLAN.md).
- Built an isolated, pure-TypeScript hybrid search engine under `src/lib/search/` (zero React, DOM, or Node imports).
- Added 27 comprehensive search engine unit tests derived from the real 600-company dataset (36 total unit tests passing).
- Built and ran a reproducible Mulberry32-seeded benchmark with separate tuning (`seed 20261228`) and evaluation (`seed 99117733`) splits, including 20 hard-negative queries per run.
- Identified and fixed a real Fuse.js latency spike on 200-char pasted queries (`432.64 ms → 29.62 ms`, **14.6× faster**).
- Documented methodology, thresholds, measured metrics, optimization before/after, and limitations in [SEARCH_QUALITY.md](file:///c:/Users/user/Desktop/FileSure/docs/SEARCH_QUALITY.md).

### 2. Files Created / Modified
- **Search engine (`src/lib/search/`):** [types.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/types.ts), [normalize.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/normalize.ts), [similarity.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/similarity.ts), [filters.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/filters.ts), [build-index.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/build-index.ts), [rank.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/rank.ts), [suggestions.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/suggestions.ts), [index.ts](file:///c:/Users/user/Desktop/FileSure/src/lib/search/index.ts)
- **Tests, benchmark & docs:** [search.test.ts](file:///c:/Users/user/Desktop/FileSure/tests/unit/search.test.ts), [benchmark-search.ts](file:///c:/Users/user/Desktop/FileSure/scripts/benchmark-search.ts), [SEARCH_QUALITY.md](file:///c:/Users/user/Desktop/FileSure/docs/SEARCH_QUALITY.md), [package.json](file:///c:/Users/user/Desktop/FileSure/package.json), [PLAN.md](file:///c:/Users/user/Desktop/FileSure/PLAN.md), [AI_STEERING.md](file:///c:/Users/user/Desktop/FileSure/docs/AI_STEERING.md)

### 3. Key Search Design Decisions
- **Tiered hybrid ranking (Tiers 1–11):** `exact_cin` (1) → `exact_name` (2) → `normalized_name` (3) → `exact_old_name` (4) → `normalized_old_name` (5) → `prefix_cin` / `fuzzy_cin` (6) → `core_exact` (7) → `strong_prefix` / `multi_token` (8) → `partial` (9) → `fuzzy_high` (10) → `fuzzy_low` / weighted `partial` (11).
- **Dynamic smooth IDF (zero hardcoded words):** Computed at index build time so rare brand stems dominate over ubiquitous sector/`India`/suffix tokens, solving the 43-token combinatorial false-positive problem.
- **Hidden `old_name` collision protection:** Normalized current names (Tier 3) outrank exact/normalized colliding former names (Tiers 4–5), ensuring all 53 colliding `old_name` entries behave consistently.
- **Strict identifier & short-query safety:** Length 1 matches strict word-start prefix only; length ≤ 2 disables fuzzy; CIN typo tolerance requires length ≥ 15 and edit distance ≤ 2 and sets `isApproximate: true`.
- **Zero active-status bias:** Ties break strictly by score, field priority, and ascending `company_number`.
- **Before-pagination filtering:** Returns both filtered `results` and `unfilteredTotal` for Phase 4 recovery UX.

### 4. Actual Verification & Benchmark Results
- `npm run typecheck`: **PASS**
- `npm run lint`: **PASS**
- `npm run test:unit`: **PASS** — **36/36 tests** (`dataset.test.ts`: 9, `search.test.ts`: 27; `search.test.ts` dropped `2,054 ms → 602 ms`).
- `npm run benchmark` (**Evaluation split, seed `99117733` — 275 positive, 20 standard negative, 10 hard negative**):
  - **Top-1:** `100.0%` on `exact_cin`, `cin_typo`, `exact_name`, `suffix_abbrev`, `paren_india`, `partial_name`, `reordered_tokens`, `typo_delete`, `typo_insert`, `typo_substitute`, `typo_transpose`.
  - **`exact_old_name` / `old_name_typo`:** Top-1 `45.0%` / `20.0%` (expected: colliding current names outrank former names by design), **Top-5 `100.0%`**, MRR `0.675` / `0.508`.
  - **Overall positive:** Top-1 **`91.6%`**, Top-5 **`100.0%`**, MRR **`0.950`**.
  - **False-positive rate:** **`0.0%`** (0/20 standard negatives, 0/10 hard negatives like `"Flipkart Logistics Private Limited"`).
  - **Latency:** avg **`16.55 ms`**, p95 **`33.65 ms`** (tuning: avg **`16.92 ms`**, p95 **`36.34 ms`**).

### 5. Identified Issues & Limitations (For Review)
- Multi-word typos such as `"Bluepeak Logstics"` rank `"Bluepeak Logistics India Private Limited"` #1 cleanly, but return `25` total results because Tier 11 fallback also surfaces `Bluepeak *` partial matches. Worth deciding whether to keep broad recall or tighten Tier 11.
- No phonetic matching (e.g., `ph` vs `f`); intentionally omitted to avoid extra false positives.
- Very short (3–4 char) brand stems cap edit distance at `1` to suppress noise.
- Synthetic benchmark typos test single-character mutations; real multi-edit typos can occasionally fall back to suggestions.

### 6. Git Commit Summary
- `edaf111` — `feat: implement hybrid company search engine`
- `f4f4abd` — `test: add search correctness tests and benchmark`

### 7. Manual Verification Commands
```powershell
npm run typecheck
npm run lint
npm run test:unit
npm run benchmark
```
What to review:
1. Ranking order for `old_name` collisions (current normalized name Tier 3 above colliding former name Tiers 4–5).
2. Tier 11 fallback breadth on queries like `"Bluepeak Logstics"`.
3. [SEARCH_QUALITY.md](file:///c:/Users/user/Desktop/FileSure/docs/SEARCH_QUALITY.md) metrics, thresholds, and latency optimization.

### 8. Next Planned Actions (After Approval)
Proceed to **Phase 3 (User Interface Implementation)** and **Phase 4 (Edge Cases, Responsiveness & Accessibility)**, then stop at **Human Review Checkpoint 3**.

**Waiting for your Checkpoint 2 search quality review and authorization to proceed to Phase 3.**

---

## Step 158 - USER_EXPLICIT

**Type:** USER_INPUT
**Timestamp:** 2026-12-29T04:10:09Z

### status

DONE

### content

<USER_REQUEST>
Act as an information retrieval specialist. Evaluate the search engine against the actual dataset using unseen exact, ambiguous, misspelled, former-name and company-number queries. Identify false positives, false negatives and ranking failures. Improve the general ranking algorithm, not individual test cases. Rerun benchmarks and document measured before-and-after results.
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-12-29T09:40:09+05:30.
</ADDITIONAL_METADATA>

---

## Step 159 - MODEL

**Type:** PLANNER_RESPONSE
**Timestamp:** 2026-12-29T04:10:10Z

### status

DONE

### model

gemini-helium-high

### input_tokens

```json
3055
```

### cache_read_tokens

```json
144386
```

### output_tokens

```json
3587
```

### thinking

Task requires acting as an information retrieval specialist to evaluate search performance against varied query types. Initial focus must center on systematic failure analysis—specifically false positives, negatives, and ranking defects—before tuning core algorithmic parameters globally rather than patch-fixing specific cases.

Initial heuristic evaluation remains insufficient for edge-case resilience, requiring an adversarial probe script to target unseen failure modes. Constructing rigorous test suites covering punctuation variants, colliding duplicate names, multi-token typos, and former-name permutations to expose deep ranking vulnerabilities and baseline degradation.

Verifying ranking hierarchy for colliding historical names requires ensuring former identities trail exact matches without getting obscured by weak fuzzy overlaps. Adversarial identifier perturbations and generic legal-term queries must be tested to expose precision bottlenecks and false-positive vulnerabilities under high noise conditions.



### tool_calls

```json
[
    {
        "name":  "write_file",
        "args":  {
                     "Content":  "import { readFileSync } from \u0027node:fs\u0027;\nimport { resolve } from \u0027node:path\u0027;\nimport type { CompanyRecord } from \u0027C:/Users/user/Desktop/FileSure/src/types/company.ts\u0027;\nimport { createSearchEngine, normalizeName } from \u0027C:/Users/user/Desktop/FileSure/src/lib/search/index.ts\u0027;\n\nconst companies = JSON.parse(\n  readFileSync(resolve(\u0027C:/Users/user/Desktop/FileSure/src/data/companies.json\u0027), \u0027utf8\u0027),\n) as CompanyRecord[];\nconst engine = createSearchEngine(companies);\n\nconsole.log(\u0027=== 1. EXHAUSTIVE OLD_NAME AUDIT (all 90 records) ===\u0027);\nlet oldMissed = 0;\nlet oldBuriedBelow5 = 0;\nlet oldBuriedBelow10 = 0;\nlet nonCollidingNotRank1 = 0;\nlet collidingBeatCurrent = 0;\nlet oldNormSwappedMissed = 0;\nconst curNormSet = new Set(companies.map((c) =\u003e normalizeName(c.name).normalized));\nconst oldBuriedSamples: unknown[] = [];\n\nfor (const c of companies) {\n  if (!c.old_name) continue;\n  const oNorm = normalizeName(c.old_name).normalized;\n  const collidesWithCurrent = curNormSet.has(oNorm);\n\n  const res = engine.search({ query: c.old_name });\n  const idx = res.results.findIndex((r) =\u003e r.company.company_number === c.company_number);\n  if (idx === -1) {\n    oldMissed++;\n    console.log(\u0027  OLD MISSED:\u0027, c.company_number, c.old_name);\n  } else {\n    if (idx \u003e= 5) {\n      oldBuriedBelow5++;\n      oldBuriedSamples.push({ id: c.company_number, old: c.old_name, rank: idx + 1, total: res.results.length, collides: collidesWithCurrent, top3: res.results.slice(0, 3).map((r) =\u003e `${r.company.name}:${r.match.type}`) });\n    }\n    if (idx \u003e= 10) oldBuriedBelow10++;\n    if (!collidesWithCurrent \u0026\u0026 res.results[idx]!.match.tier !== res.results[0]!.match.tier) {\n      nonCollidingNotRank1++;\n      console.log(\u0027  NON-COLLIDING OLD NOT TOP TIER:\u0027, c.old_name, \u0027rank\u0027, idx + 1, \u0027got tier\u0027, res.results[0]?.match.tier, res.results[0]?.match.type);\n    }\n    if (collidesWithCurrent \u0026\u0026 res.results[0]?.match.field !== \u0027name\u0027) {\n      collidingBeatCurrent++;\n      console.log(\u0027  COLLIDING OLD BEAT CURRENT:\u0027, c.old_name, res.results[0]?.company.name);\n    }\n  }\n\n  // Swap Pvt Ltd \u003c-\u003e Private Limited\n  const swapped = /pvt ltd$/i.test(c.old_name)\n    ? c.old_name.replace(/pvt ltd$/i, \u0027Private Limited\u0027)\n    : c.old_name.replace(/private limited$/i, \u0027Pvt Ltd\u0027);\n  if (swapped !== c.old_name) {\n    const r2 = engine.search({ query: swapped });\n    const i2 = r2.results.findIndex((r) =\u003e r.company.company_number === c.company_number);\n    if (i2 === -1) oldNormSwappedMissed++;\n  }\n}\nconsole.log({ oldMissed, oldBuriedBelow5, oldBuriedBelow10, nonCollidingNotRank1, collidingBeatCurrent, oldNormSwappedMissed });\nif (oldBuriedSamples.length \u003e 0) console.log(\u0027  Buried samples:\u0027, JSON.stringify(oldBuriedSamples.slice(0, 5), null, 2));\n\nconsole.log(\u0027\\n=== 2. MULTI-WORD \u0026 HARD TYPO / SPLIT / MERGED QUERIES ===\u0027);\nconst hardPositives = [\n  [\u0027mnthn logstics\u0027, \u0027Manthan Logistics\u0027],\n  [\u0027chndika textles\u0027, \u0027Chandika Textiles\u0027],\n  [\u0027falkonry helthcre\u0027, \u0027Falconry Healthcare\u0027],\n  [\u0027wesbrooke steelz\u0027, \u0027Westbrooke Steels\u0027],\n  [\u0027kaverya chemcls\u0027, \u0027Kaveriya Chemicals\u0027],\n  [\u0027indryani packging\u0027, \u0027Indrayani Packaging\u0027],\n  [\u0027rangolya food\u0027, \u0027Rangoliya\u0027],\n  [\u0027blue peak trading\u0027, \u0027Bluepeak Trading\u0027],\n  [\u0027west brooke steels\u0027, \u0027Westbrooke Steels\u0027],\n  [\u0027lotus field agro\u0027, \u0027Lotusfield Agro\u0027],\n  [\u0027vasundhrachemicals\u0027, \u0027Vasundhra Chemicals\u0027],\n  [\u0027harbourlysteels\u0027, \u0027Harbourly Steels\u0027],\n  [\u0027quillon agro limited\u0027, \u0027Quillon Agro\u0027],\n  [\u0027manthan pvt ltd\u0027, \u0027Manthan\u0027],\n  [\u0027sahyadriya india\u0027, \u0027Sahyadriya\u0027],\n  [\u0027tarangini chemicals (ind) pvt ltd\u0027, \u0027Tarangini Chemicals\u0027],\n  [\u0027bluepeak logstics\u0027, \u0027Bluepeak Logistics\u0027],\n  [\u0027yashodeep software inda pvt ltd\u0027, \u0027Yashodeep Software India\u0027],\n  [\u0027nilgirika foods\u0027, \u0027Nilgirica Foods\u0027],\n  [\u0027jaldhara infa\u0027, \u0027Jaldhara Infra\u0027],\n  [\u0027parvatiya electrcls\u0027, \u0027Parvatiya Electricals\u0027],\n  [\u0027zephyrus packagin\u0027, \u0027Zephyrus Packaging\u0027],\n  [\u0027devgiri healhcare\u0027, \u0027Devgiri Healthcare\u0027],\n  [\u0027udayan traiding\u0027, \u0027Udayan Trading\u0027],\n  [\u0027orchidale sftwre\u0027, \u0027Orchidale Software\u0027],\n  [\u0027aarohan chmicals\u0027, \u0027Aarohan Chemicals\u0027],\n];\n\nfor (const [q, expected] of hardPositives) {\n  const r = engine.search({ query: q });\n  const top = r.results[0];\n  const ok = top \u0026\u0026 top.company.name.toLowerCase().includes(expected.toLowerCase());\n  const topTier = top?.match.tier;\n  const exactHits = r.results.filter((x) =\u003e x.company.name.toLowerCase().includes(expected.toLowerCase())).length;\n  console.log(`${ok ? \u0027OK  \u0027 : \u0027MISS\u0027} | \"${q}\" -\u003e count=${r.results.length} (relevant≈${exactHits}) | top=${top ? `${top.company.name} [T${topTier}:${top.match.type}:${top.match.score.toFixed(1)}]` : \u0027NONE\u0027}`);\n}\n\nconsole.log(\u0027\\n=== 3. COMPANY NUMBER (CIN) ADVERSARIAL ===\u0027);\nconst cinCases = [\n  \u0027U63241UP2023PTC100000\u0027,\n  \u0027U63241PU2023PTC100000\u0027, // transposed UP -\u003e PU\n  \u0027U63241UP2023PTC10000\u0027,  // deleted last digit (20 chars)\n  \u0027U63241UP2023PTC1000000\u0027, // extra digit (22 chars)\n  \u0027U63241 UP 2023 PTC 100000\u0027, // spaced\n  \u0027U63241UP2023PTC999999\u0027, // same prefix, bogus tail!\n  \u0027U99999ZZ2099PTC999999\u0027, // completely bogus CIN\n  \u00272023PTC\u0027,\n  \u0027MH1991PTC\u0027,\n  \u002710000\u0027,\n  \u00272023\u0027,\n  \u0027U63\u0027,\n  \u0027PTC100411\u0027,\n  \u0027100411\u0027,\n];\nfor (const q of cinCases) {\n  const r = engine.search({ query: q });\n  console.log(`\"${q}\" -\u003e count=${r.results.length} | top=${r.results[0] ? `${r.results[0].company.company_number} [T${r.results[0].match.tier}:${r.results[0].match.type}:approx=${r.results[0].match.isApproximate}]` : \u0027NONE\u0027}`);\n}\n\nconsole.log(\u0027\\n=== 4. PRECISION / FALSE-POSITIVE TRAPS ===\u0027);\nconst traps = [\n  \u0027Private Limited\u0027,\n  \u0027Pvt Ltd\u0027,\n  \u0027Limited\u0027,\n  \u0027India\u0027,\n  \u0027(India)\u0027,\n  \u0027India Private Limited\u0027,\n  \u0027Horizon Chemicals\u0027,\n  \u0027Apex Logistics\u0027,\n  \u0027Zenith Healthcare\u0027,\n  \u0027Summit Software\u0027,\n  \u0027Nova Agro\u0027,\n  \u0027Bluepeak Trading Mumbai\u0027,\n  \u0027Manthan Logistics Delhi\u0027,\n  \u0027x\u0027,\n  \u0027q\u0027,\n  \u0027zz\u0027,\n  \u0027in\u0027,\n  \u002712\u0027,\n  \u0027@@@\u0027,\n  \u0027   private   \u0027,\n];\nfor (const q of traps) {\n  const r = engine.search({ query: q });\n  console.log(`\"${q}\" -\u003e count=${r.results.length} | top=${r.results[0] ? `${r.results[0].company.name} [T${r.results[0].match.tier}:${r.results[0].match.type}]` : \u0027NONE\u0027} | suggestions=${r.suggestions.map((s) =\u003e s.query).join(\u0027,\u0027)}`);\n}\n\nconsole.log(\u0027\\n=== 5. RANKING PRECISION AUDIT: BLUEPEAK LOGSTICS BREAKDOWN ===\u0027);\nconst bp = engine.search({ query: \u0027bluepeak logstics\u0027 });\nfor (const r of bp.results.slice(0, 12)) {\n  console.log(`  T${r.match.tier} ${r.match.type.padEnd(11)} score=${r.match.score.toFixed(2)} | ${r.company.name} | old=${r.company.old_name ?? \u0027-\u0027}`);\n}\nconsole.log(\u0027  ... tail:\u0027);\nfor (const r of bp.results.slice(-3)) {\n  console.log(`  T${r.match.tier} ${r.match.type.padEnd(11)} score=${r.match.score.toFixed(2)} | ${r.company.name} | old=${r.company.old_name ?? \u0027-\u0027}`);\n}\n",
                     "Overwrite":  true,
                     "Path":  "C:\\Users\\user\\.gemini\\antigravity\\brain\\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\\scratch\\ir-audit.ts"
                 }
    },
    {
        "name":  "run_command",
        "args":  {
                     "CommandLine":  "npx tsx C:\\Users\\user\\.gemini\\antigravity\\brain\\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\\scratch\\ir-audit.ts",
                     "WaitMsBeforeAsync":  10000,
                     "toolSummary":  "Run adversarial IR audit on real dataset"
                 }
    }
]
```

---

## Step 160 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:10:26Z

### status

DONE

### content

Created At: 2026-12-29T09:40:26+05:30
Completed At: 2026-12-29T09:40:27+05:30
Created file.

---

## Step 161 - MODEL

**Type:** GENERIC
**Timestamp:** 2026-12-29T04:10:27Z

### status

DONE

### content

Created At: 2026-12-29T09:40:27+05:30
Completed At: 2026-12-29T09:40:37+05:30
Command exited with code 0.

Command output:
npm notice run filesure-company-search@0.1.0 npx
npm notice run tsx C:\Users\user\.gemini\antigravity\brain\cffd47b2-a3f5-4b95-9d06-715bcc90fca5\scratch\ir-audit.ts
=== 1. EXHAUSTIVE OLD_NAME AUDIT (all 90 records) ===
{
  oldMissed: 0,
  oldBuriedBelow5: 0,
  oldBuriedBelow10: 0,
  nonCollidingNotRank1: 0,
  collidingBeatCurrent: 0,
  oldNormSwappedMissed: 0
}

=== 2. MULTI-WORD & HARD TYPO / SPLIT / MERGED QUERIES ===
OK   | "mnthn logstics" -> count=7 (relevant≈7) | top=Manthan Logistics Limited [T10:fuzzy_high:71.7]
