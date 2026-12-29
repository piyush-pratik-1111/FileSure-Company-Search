import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CompanyRecord } from '../src/types/company.ts';
import { createSearchEngine, normalizeName } from '../src/lib/search/index.ts';

/**
 * Deterministic PRNG (Mulberry32) so benchmark splits and typo generation are 100% reproducible.
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type QueryCategory =
  | 'exact_cin'
  | 'cin_typo'
  | 'exact_name'
  | 'exact_old_name'
  | 'suffix_abbrev'
  | 'paren_india'
  | 'partial_name'
  | 'reordered_tokens'
  | 'typo_delete'
  | 'typo_insert'
  | 'typo_substitute'
  | 'typo_transpose'
  | 'old_name_typo'
  | 'negative'
  | 'hard_negative';

interface BenchmarkCase {
  category: QueryCategory;
  split: 'tuning' | 'eval';
  query: string;
  /** Valid acceptable CINs (accounts for legitimate duplicate/equivalent names). */
  expectedCins: Set<string>;
  /** True when the expected target set has size === 1 (unambiguous top-1 check). */
  unambiguous: boolean;
}

function mutateDelete(word: string, rng: () => number): string {
  if (word.length < 5) return word;
  const idx = 1 + Math.floor(rng() * (word.length - 2));
  return word.slice(0, idx) + word.slice(idx + 1);
}

function mutateInsert(word: string, rng: () => number): string {
  if (word.length < 4) return word;
  const idx = 1 + Math.floor(rng() * (word.length - 2));
  const chars = 'aeioulnrst';
  const ch = chars[Math.floor(rng() * chars.length)] ?? 'e';
  return word.slice(0, idx) + ch + word.slice(idx);
}

function mutateSubstitute(word: string, rng: () => number): string {
  if (word.length < 5) return word;
  const idx = 1 + Math.floor(rng() * (word.length - 2));
  const replacements: Record<string, string> = {
    a: 'e',
    e: 'a',
    i: 'e',
    o: 'u',
    u: 'o',
    k: 'c',
    c: 'k',
    s: 'z',
    n: 'm',
    m: 'n',
  };
  const orig = word[idx]?.toLowerCase() ?? 'a';
  const rep = replacements[orig] ?? (orig === 'x' ? 'y' : 'x');
  return word.slice(0, idx) + rep + word.slice(idx + 1);
}

function mutateTranspose(word: string, rng: () => number): string {
  if (word.length < 5) return word;
  const idx = 1 + Math.floor(rng() * (word.length - 3));
  if (word[idx] === word[idx + 1]) return mutateSubstitute(word, rng);
  return word.slice(0, idx) + word[idx + 1] + word[idx] + word.slice(idx + 2);
}

function mutateCin(cin: string, rng: () => number): string {
  // Flip one digit in the trailing 6-digit sequence.
  const idx = 15 + Math.floor(rng() * 6);
  const digit = Number(cin[idx] ?? '0');
  const next = String((digit + 1 + Math.floor(rng() * 8)) % 10);
  return cin.slice(0, idx) + next + cin.slice(idx + 1);
}

function abbreviateSuffix(name: string): string {
  return name.replace(/\bPrivate Limited$/i, 'Pvt Ltd').replace(/\bLimited$/i, 'Ltd');
}

function buildCases(
  records: CompanyRecord[],
  seed: number,
  split: 'tuning' | 'eval',
): BenchmarkCase[] {
  const rng = createRng(seed);
  const cases: BenchmarkCase[] = [];

  // Map normalized current names and core names -> set of CINs sharing that exact representation.
  const byNormName = new Map<string, Set<string>>();
  const byNormCore = new Map<string, Set<string>>();
  const byNormOld = new Map<string, Set<string>>();
  for (const r of records) {
    const n = normalizeName(r.name);
    const s1 = byNormName.get(n.normalized) ?? new Set<string>();
    s1.add(r.company_number);
    byNormName.set(n.normalized, s1);

    const s2 = byNormCore.get(n.core) ?? new Set<string>();
    s2.add(r.company_number);
    byNormCore.set(n.core, s2);

    if (r.old_name) {
      const o = normalizeName(r.old_name);
      const s3 = byNormOld.get(o.normalized) ?? new Set<string>();
      s3.add(r.company_number);
      byNormOld.set(o.normalized, s3);
    }
  }

  // Deterministic shuffled index order
  const shuffled = [...records].sort(() => rng() - 0.5);
  const sample = <T>(arr: T[], n: number): T[] => arr.slice(0, Math.min(n, arr.length));

  // 1. Exact CIN (30)
  for (const r of sample(shuffled, 30)) {
    cases.push({
      category: 'exact_cin',
      split,
      query: r.company_number,
      expectedCins: new Set([r.company_number]),
      unambiguous: true,
    });
  }

  // 2. Single-digit CIN typo (20)
  for (const r of sample(shuffled.slice(30), 20)) {
    cases.push({
      category: 'cin_typo',
      split,
      query: mutateCin(r.company_number, rng),
      expectedCins: new Set([r.company_number]),
      unambiguous: true,
    });
  }

  // 3. Exact registered name (30)
  for (const r of sample(shuffled.slice(50), 30)) {
    const n = normalizeName(r.name);
    const expected = byNormName.get(n.normalized) ?? new Set([r.company_number]);
    cases.push({
      category: 'exact_name',
      split,
      query: r.name,
      expectedCins: expected,
      unambiguous: expected.size === 1,
    });
  }

  // 4. Exact former name (20) — accept either current owners or former owners with same normalized name
  const withOld = shuffled.filter((r) => r.old_name !== null);
  for (const r of sample(withOld, 20)) {
    const o = normalizeName(r.old_name!);
    const expected = new Set<string>([
      ...(byNormOld.get(o.normalized) ?? []),
      ...(byNormName.get(o.normalized) ?? []),
    ]);
    // Note: if current name collides with old_name, top-1 should be a current name, so check inclusion in expected
    cases.push({
      category: 'exact_old_name',
      split,
      query: r.old_name!,
      expectedCins: new Set([r.company_number]),
      unambiguous: !byNormName.has(o.normalized) && expected.size === 1,
    });
  }

  // 5. Abbreviated legal suffixes (25)
  for (const r of sample(shuffled.slice(80), 25)) {
    const n = normalizeName(r.name);
    const expected = byNormName.get(n.normalized) ?? new Set([r.company_number]);
    cases.push({
      category: 'suffix_abbrev',
      split,
      query: abbreviateSuffix(r.name),
      expectedCins: expected,
      unambiguous: expected.size === 1,
    });
  }

  // 6. Parenthetical (India) queried without parens (all up to 10 per split)
  const parenRecords = shuffled.filter((r) => r.name.includes('(India)'));
  for (const r of sample(parenRecords, 10)) {
    const n = normalizeName(r.name);
    const expected = byNormName.get(n.normalized) ?? new Set([r.company_number]);
    cases.push({
      category: 'paren_india',
      split,
      query: r.name.replace('(India)', 'India'),
      expectedCins: expected,
      unambiguous: expected.size === 1,
    });
  }

  // 7. Partial core name (brand + sector without suffix) (25)
  for (const r of sample(shuffled.slice(105), 25)) {
    const n = normalizeName(r.name);
    const parts = n.core.split(' ').slice(0, 2);
    const partial = parts.join(' ');
    const matching = new Set(
      records
        .filter((cand) => normalizeName(cand.name).core.startsWith(partial))
        .map((cand) => cand.company_number),
    );
    cases.push({
      category: 'partial_name',
      split,
      query: partial,
      expectedCins: matching,
      unambiguous: matching.size === 1,
    });
  }

  // 8. Reordered core tokens (20)
  for (const r of sample(shuffled.slice(130), 20)) {
    const n = normalizeName(r.name);
    const reordered = [...n.coreTokens].reverse().join(' ');
    const expected = byNormCore.get(n.core) ?? new Set([r.company_number]);
    cases.push({
      category: 'reordered_tokens',
      split,
      query: reordered,
      expectedCins: expected,
      unambiguous: expected.size === 1,
    });
  }

  // 9–12. Single-character typos on core names (20 each = 80 typo queries per split)
  const typoMutators: Array<{
    cat: QueryCategory;
    fn: (w: string, rng: () => number) => string;
    offset: number;
  }> = [
    { cat: 'typo_delete', fn: mutateDelete, offset: 150 },
    { cat: 'typo_insert', fn: mutateInsert, offset: 170 },
    { cat: 'typo_substitute', fn: mutateSubstitute, offset: 190 },
    { cat: 'typo_transpose', fn: mutateTranspose, offset: 210 },
  ];

  for (const { cat, fn, offset } of typoMutators) {
    for (const r of sample(shuffled.slice(offset), 20)) {
      const n = normalizeName(r.name);
      const firstWord = n.coreTokens[0] ?? '';
      const mutatedFirst = fn(firstWord, rng);
      const query = [mutatedFirst, ...n.coreTokens.slice(1)].join(' ');
      const expected = byNormCore.get(n.core) ?? new Set([r.company_number]);
      cases.push({
        category: cat,
        split,
        query,
        expectedCins: expected,
        unambiguous: expected.size === 1,
      });
    }
  }

  // 13. Former-name typos (15)
  for (const r of sample(withOld.slice(20), 15)) {
    const o = normalizeName(r.old_name!);
    const firstWord = o.coreTokens[0] ?? '';
    const mutatedFirst = mutateDelete(firstWord, rng);
    const query = [mutatedFirst, ...o.coreTokens.slice(1)].join(' ');
    cases.push({
      category: 'old_name_typo',
      split,
      query,
      expectedCins: new Set([r.company_number]),
      unambiguous: false,
    });
  }

  // 14. Unrelated negative queries (20 per split)
  const negativePool =
    split === 'tuning'
      ? [
          'zxqwvbnm',
          'qqqwwweee',
          'Tata Motors Limited',
          'Infosys Limited',
          'Reliance Industries',
          'Wipro Technologies',
          'HDFC Bank Limited',
          'Bharti Airtel',
          'Mahindra Group',
          'Bajaj Finserv',
          'asdfghjkl',
          'plmkoijnb',
          'xyzcorp global',
          'quantum nebula pvt ltd',
          'silverstone ventures',
          'meridian capital',
          'U99999ZZ2099PTC999999',
          '99887766',
          'nonexistent company',
          'lorem ipsum dolor',
        ]
      : [
          'mnbvcxz',
          'pqrsssstuv',
          'ICICI Bank Limited',
          'Larsen Toubro',
          'Hindustan Unilever',
          'Asian Paints',
          'Sun Pharmaceutical',
          'Maruti Suzuki',
          'Adani Enterprises',
          'State Bank',
          'qwertyuiop',
          'lkjhgfdsa',
          'northstar holdings',
          'obsidian robotics',
          'emerald fintech',
          'aurora biosciences',
          'U88888XX2098PLC888888',
          '77665544',
          'missing entity',
          'foobar baz',
        ];

  for (const neg of negativePool) {
    cases.push({
      category: 'negative',
      split,
      query: neg,
      expectedCins: new Set(),
      unambiguous: false,
    });
  }

  // 15. Hard negative queries: real-sounding UNKNOWN brand paired with KNOWN sector + suffix (10 per split)
  const hardNegatives =
    split === 'tuning'
      ? [
          'Infosys Chemicals Private Limited',
          'Tata Logistics Pvt Ltd',
          'Reliance Trading Limited',
          'Wipro Foods India Private Limited',
          'Amazon Software Private Limited',
          'Google Healthcare Private Limited',
          'Microsoft Steels Limited',
          'Zomato Packaging Pvt Ltd',
          'Swiggy Agro Private Limited',
          'Paytm Textiles India Limited',
        ]
      : [
          'Flipkart Logistics Private Limited',
          'Ola Electricals Pvt Ltd',
          'Uber Infra Limited',
          'Netflix Foods Private Limited',
          'Apple Chemicals India Private Limited',
          'Nvidia Software Private Limited',
          'Oracle Healthcare Limited',
          'Adobe Packaging Pvt Ltd',
          'Stripe Trading Private Limited',
          'Airbnb Textiles India Limited',
        ];

  for (const hneg of hardNegatives) {
    cases.push({
      category: 'hard_negative',
      split,
      query: hneg,
      expectedCins: new Set(),
      unambiguous: false,
    });
  }

  return cases;
}

interface MetricSummary {
  total: number;
  unambiguousCount: number;
  top1Hits: number;
  top5Hits: number;
  rrSum: number;
  negativeCount: number;
  falsePositives: number;
  latenciesMs: number[];
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx] ?? 0;
}

function evaluate(cases: BenchmarkCase[], engine: ReturnType<typeof createSearchEngine>) {
  const byCategory = new Map<QueryCategory, MetricSummary>();
  const overall: MetricSummary = {
    total: 0,
    unambiguousCount: 0,
    top1Hits: 0,
    top5Hits: 0,
    rrSum: 0,
    negativeCount: 0,
    falsePositives: 0,
    latenciesMs: [],
  };
  const failures: Array<{
    category: QueryCategory;
    query: string;
    expected: string[];
    gotTop3: string[];
  }> = [];

  for (const tc of cases) {
    const cat = byCategory.get(tc.category) ?? {
      total: 0,
      unambiguousCount: 0,
      top1Hits: 0,
      top5Hits: 0,
      rrSum: 0,
      negativeCount: 0,
      falsePositives: 0,
      latenciesMs: [],
    };
    byCategory.set(tc.category, cat);

    const res = engine.search({ query: tc.query });
    cat.total += 1;
    overall.total += 1;
    cat.latenciesMs.push(res.durationMs);
    overall.latenciesMs.push(res.durationMs);

    if (tc.category === 'negative' || tc.category === 'hard_negative') {
      cat.negativeCount += 1;
      overall.negativeCount += 1;
      if (res.results.length > 0) {
        cat.falsePositives += 1;
        overall.falsePositives += 1;
        failures.push({
          category: tc.category,
          query: tc.query,
          expected: [],
          gotTop3: res.results.slice(0, 3).map((r) => `${r.company.name} (${r.match.type})`),
        });
      }
      continue;
    }

    const rankIdx = res.results.findIndex((r) => tc.expectedCins.has(r.company.company_number));
    const inTop1 = rankIdx === 0;
    const inTop5 = rankIdx >= 0 && rankIdx < 5;
    const rr = rankIdx >= 0 ? 1 / (rankIdx + 1) : 0;

    cat.rrSum += rr;
    overall.rrSum += rr;
    if (inTop5) {
      cat.top5Hits += 1;
      overall.top5Hits += 1;
    }
    if (tc.unambiguous) {
      cat.unambiguousCount += 1;
      overall.unambiguousCount += 1;
      if (inTop1) {
        cat.top1Hits += 1;
        overall.top1Hits += 1;
      }
    } else if (inTop1) {
      cat.top1Hits += 1;
      overall.top1Hits += 1;
    }

    if (!inTop5) {
      failures.push({
        category: tc.category,
        query: tc.query,
        expected: [...tc.expectedCins].slice(0, 2),
        gotTop3: res.results
          .slice(0, 3)
          .map((r) => `${r.company.company_number}:${r.company.name} (${r.match.type})`),
      });
    }
  }

  return { byCategory, overall, failures };
}

function fmtPct(num: number, den: number): string {
  if (den === 0) return 'n/a';
  return `${((num / den) * 100).toFixed(1)}%`;
}

function printSplitReport(label: string, result: ReturnType<typeof evaluate>): void {
  const { byCategory, overall, failures } = result;
  const positiveTotal = overall.total - overall.negativeCount;
  const sortedLat = [...overall.latenciesMs].sort((a, b) => a - b);
  const avgLat = sortedLat.reduce((a, b) => a + b, 0) / Math.max(1, sortedLat.length);
  const p95Lat = percentile(sortedLat, 95);

  console.log(
    `\n=== ${label} (${overall.total} queries: ${positiveTotal} positive, ${overall.negativeCount} negative) ===`,
  );
  console.log(`Category         | Queries | Top-1   | Top-5   | MRR    | FP Rate`);
  console.log(`-----------------+---------+---------+---------+--------+--------`);
  for (const [cat, m] of byCategory.entries()) {
    if (cat === 'negative' || cat === 'hard_negative') {
      console.log(
        `${cat.padEnd(16)} | ${String(m.total).padStart(7)} | n/a     | n/a     | n/a    | ${fmtPct(m.falsePositives, m.negativeCount).padStart(6)}`,
      );
    } else {
      const mrr = m.total > 0 ? (m.rrSum / m.total).toFixed(3) : 'n/a';
      console.log(
        `${cat.padEnd(16)} | ${String(m.total).padStart(7)} | ${fmtPct(m.top1Hits, m.total).padStart(7)} | ${fmtPct(m.top5Hits, m.total).padStart(7)} | ${mrr.padStart(6)} | n/a`,
      );
    }
  }
  console.log(`-----------------+---------+---------+---------+--------+--------`);
  console.log(
    `Overall positive | ${String(positiveTotal).padStart(7)} | ${fmtPct(overall.top1Hits, positiveTotal).padStart(7)} | ${fmtPct(overall.top5Hits, positiveTotal).padStart(7)} | ${(overall.rrSum / Math.max(1, positiveTotal)).toFixed(3).padStart(6)} | ${fmtPct(overall.falsePositives, overall.negativeCount).padStart(6)}`,
  );
  console.log(`Latency: avg ${avgLat.toFixed(2)} ms | p95 ${p95Lat.toFixed(2)} ms`);
  console.log(`Failures (missed Top-5 or negative FP): ${failures.length}`);
  if (failures.length > 0) {
    for (const f of failures.slice(0, 12)) {
      console.log(
        `  [${f.category}] "${f.query}" -> expected: ${f.expected.join(', ') || 'NONE'} | got: ${f.gotTop3.join(' | ') || 'NONE'}`,
      );
    }
  }
}

function main(): void {
  const companies = JSON.parse(
    readFileSync(resolve(process.cwd(), 'src/data/companies.json'), 'utf8'),
  ) as CompanyRecord[];
  const engine = createSearchEngine(companies);

  const tuningCases = buildCases(companies, 20261228, 'tuning');
  const evalCases = buildCases(companies, 99117733, 'eval');

  printSplitReport('TUNING SPLIT (seed 20261228)', evaluate(tuningCases, engine));
  printSplitReport('EVALUATION SPLIT (seed 99117733)', evaluate(evalCases, engine));
}

main();
