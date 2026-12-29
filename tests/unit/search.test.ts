import { describe, expect, it } from 'vitest';
import companies from '../../src/data/companies.json';
import {
  MAX_QUERY_LENGTH,
  createSearchEngine,
  damerauLevenshtein,
  isIdentifierLikeQuery,
  normalizeCin,
  normalizeName,
} from '../../src/lib/search/index.ts';

const engine = createSearchEngine(companies);

describe('normalization & similarity primitives', () => {
  it('normalizes case, whitespace, punctuation, and legal suffixes without losing core words', () => {
    const a = normalizeName('  Girnar   Infra (India)  Ltd. ');
    const b = normalizeName('Girnar Infra India Limited');
    expect(a.normalized).toBe('girnar infra india limited');
    expect(a.normalized).toBe(b.normalized);
    expect(a.core).toBe('girnar infra india');

    const pvt1 = normalizeName('Quillon Packaging Pvt. Ltd.');
    const pvt2 = normalizeName('Quillon Packaging Private Limited');
    const pvt3 = normalizeName('Quillon Packaging Private Ltd');
    expect(pvt1.normalized).toBe(pvt2.normalized);
    expect(pvt3.normalized).toBe(pvt2.normalized);
    expect(pvt1.core).toBe('quillon packaging');
  });

  it('normalizes Unicode NFKC and preserves meaningful tokens', () => {
    const n = normalizeName('Ｍａｎｔｈａｎ  Logistics\u00A0Pvt Ltd');
    expect(n.normalized).toBe('manthan logistics private limited');
    expect(n.core).toBe('manthan logistics');
  });

  it('normalizes CIN separators and detects identifier-like queries conservatively', () => {
    expect(normalizeCin('u63241-up-2023-ptc-100000')).toBe('U63241UP2023PTC100000');
    expect(isIdentifierLikeQuery('U63241UP2023PTC100000')).toBe(true);
    expect(isIdentifierLikeQuery('u63241up')).toBe(true);
    expect(isIdentifierLikeQuery('100000')).toBe(true);
    expect(isIdentifierLikeQuery('Manthan')).toBe(false);
    expect(isIdentifierLikeQuery('ab12')).toBe(false);
  });

  it('computes optimal string alignment distance treating transpositions as edit cost 1', () => {
    expect(damerauLevenshtein('bluepeak', 'bleupeka')).toBe(2);
    expect(damerauLevenshtein('bluepeak', 'blupeaak')).toBe(2);
    expect(damerauLevenshtein('manthan', 'mnathan')).toBe(1);
    expect(damerauLevenshtein('kaveriya', 'kaveryia')).toBe(1);
    expect(damerauLevenshtein('identical', 'identical')).toBe(0);
    expect(damerauLevenshtein('abcdef', 'xyzxyz', 2)).toBe(3);
  });
});

describe('company_number (CIN) search', () => {
  it('ranks exact CIN above everything else and preserves record identity', () => {
    const res = engine.search({ query: 'U63241UP2023PTC100000' });
    expect(res.results).toHaveLength(1);
    expect(res.results[0]?.company.company_number).toBe('U63241UP2023PTC100000');
    expect(res.results[0]?.match.type).toBe('exact_cin');
    expect(res.results[0]?.match.tier).toBe(1);
    expect(res.results[0]?.match.isApproximate).toBe(false);
  });

  it('handles lowercase and hyphenated CIN input identically to exact CIN', () => {
    const res = engine.search({ query: 'u63241-up-2023-ptc-100000' });
    expect(res.results).toHaveLength(1);
    expect(res.results[0]?.company.company_number).toBe('U63241UP2023PTC100000');
    expect(res.results[0]?.match.type).toBe('exact_cin');
  });

  it('flags approximate CIN typos transparently and never presents them as exact', () => {
    // 1-char substitution in the final digit
    const res = engine.search({ query: 'U63241UP2023PTC100009' });
    const hit = res.results.find((r) => r.company.company_number === 'U63241UP2023PTC100000');
    expect(hit).toBeDefined();
    expect(hit?.match.type).toBe('fuzzy_cin');
    expect(hit?.match.isApproximate).toBe(true);
    expect(hit?.match.editDistance).toBe(1);
    expect(hit?.match.explanation).toMatch(/similar company number/i);
  });

  it('matches unambiguous CIN suffixes and prefixes without flooding unrelated records', () => {
    const bySuffix = engine.search({ query: '100411' });
    expect(bySuffix.results.some((r) => r.company.company_number === 'U91543WB1991PTC100411')).toBe(
      true,
    );
    expect(bySuffix.results.length).toBeLessThan(5);

    const byPrefix = engine.search({ query: 'U91543WB' });
    expect(byPrefix.results).toHaveLength(1);
    expect(byPrefix.results[0]?.company.company_number).toBe('U91543WB1991PTC100411');
  });
});

describe('exact, former-name, collision, and duplicate-name ranking', () => {
  it('preserves all duplicate exact registered names as distinct results', () => {
    const res = engine.search({ query: 'Manthan Logistics Private Limited' });
    const exactCurrent = res.results.filter((r) => r.match.type === 'exact_name');
    expect(exactCurrent).toHaveLength(5);
    expect(new Set(exactCurrent.map((r) => r.company.company_number)).size).toBe(5);
  });

  it('ranks exact current name above exact former name (raw collision)', () => {
    // U16488TG1997PTC100685 has old_name "Harbourly Electricals Private Limited"
    const res = engine.search({ query: 'Harbourly Electricals Private Limited' });
    const firstNonCurrentIdx = res.results.findIndex((r) => r.match.field !== 'name');
    const lastExactCurrentIdx = res.results.reduce(
      (acc, r, i) => (r.match.type === 'exact_name' ? i : acc),
      -1,
    );
    expect(lastExactCurrentIdx).toBeGreaterThanOrEqual(0);
    expect(firstNonCurrentIdx).toBeGreaterThan(lastExactCurrentIdx);
    const formerHit = res.results.find(
      (r) => r.company.company_number === 'U16488TG1997PTC100685',
    );
    expect(formerHit?.match.isFormerNameMatch).toBe(true);
    expect(formerHit?.match.type).toBe('exact_old_name');
  });

  it('ranks suffix-normalized current name above colliding former name (hidden Pvt Ltd collision)', () => {
    // U11134TN2000PTC130551 has old_name "Quillon Packaging Pvt Ltd"
    const res = engine.search({ query: 'Quillon Packaging Pvt Ltd' });
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0]?.match.field).toBe('name');
    expect(res.results[0]?.match.type).toBe('normalized_name');
    const formerHit = res.results.find(
      (r) => r.company.company_number === 'U11134TN2000PTC130551',
    );
    expect(formerHit?.match.isFormerNameMatch).toBe(true);
    const firstCurrentIdx = res.results.findIndex((r) => r.match.field === 'name');
    const formerIdx = res.results.findIndex(
      (r) => r.company.company_number === 'U11134TN2000PTC130551',
    );
    expect(firstCurrentIdx).toBeLessThan(formerIdx);
  });

  it('surfaces non-colliding former names at the top with explanation metadata', () => {
    // U91543WB1991PTC100411 has old_name "Everline Foods Pvt Ltd"
    const res = engine.search({ query: 'Everline Foods Pvt Ltd' });
    const hit = res.results.find((r) => r.company.company_number === 'U91543WB1991PTC100411');
    expect(hit).toBeDefined();
    expect(hit?.match.isFormerNameMatch).toBe(true);
    expect(hit?.match.matchedText).toBe('Everline Foods Pvt Ltd');
    expect(hit?.match.explanation).toMatch(/former name/i);
  });

  it('matches parenthetical (India) equivalently to plain India', () => {
    const res = engine.search({ query: 'Girnar Infra India Limited' });
    const hit = res.results.find((r) => r.company.name === 'Girnar Infra (India) Limited');
    expect(hit).toBeDefined();
    expect(hit?.match.type).toBe('normalized_name');
    expect(hit?.match.tier).toBe(3);
  });

  it('does NOT automatically boost Active companies above more relevant inactive companies', () => {
    // U63241UP2023PTC100000 is "Strike Off"
    const strikeOff = companies.find((c) => c.status === 'Strike Off');
    expect(strikeOff).toBeDefined();
    const res = engine.search({ query: strikeOff!.name });
    expect(res.results[0]?.match.type).toBe('exact_name');
    const firstTier = res.results[0]?.match.tier;
    const strikeOffHit = res.results.find(
      (r) => r.company.company_number === strikeOff!.company_number,
    );
    expect(strikeOffHit?.match.tier).toBe(firstTier);
    // Exact tie-breaking orders by company_number ascending regardless of status
    const sameTier = res.results.filter(
      (r) => r.match.tier === firstTier && r.match.score === res.results[0]?.match.score,
    );
    const ids = sameTier.map((r) => r.company.company_number);
    expect(ids).toEqual([...ids].sort());
  });
});

describe('fuzzy, typo, prefix, partial, and reordered token search', () => {
  it('handles missing, extra, substituted, and transposed characters', () => {
    const cases = [
      { query: 'Chandka Textiles', expectName: 'Chandika Textiles' }, // missing char
      { query: 'Chandikka Textiles', expectName: 'Chandika Textiles' }, // extra char
      { query: 'Chandeka Textiles', expectName: 'Chandika Textiles' }, // substituted char
      { query: 'Chnadika Textiles', expectName: 'Chandika Textiles' }, // transposition
    ];

    for (const tc of cases) {
      const res = engine.search({ query: tc.query });
      expect(res.results.length, `query=${tc.query}`).toBeGreaterThan(0);
      expect(res.results[0]?.company.name.toLowerCase(), `query=${tc.query}`).toContain(
        tc.expectName.toLowerCase(),
      );
      expect(res.results[0]?.match.isApproximate).toBe(true);
    }
  });

  it('handles typos in former names', () => {
    const res = engine.search({ query: 'Everlne Fods Pvt Ltd' });
    const hit = res.results.find((r) => r.company.company_number === 'U91543WB1991PTC100411');
    expect(hit).toBeDefined();
    expect(hit?.match.isFormerNameMatch).toBe(true);
  });

  it('handles reordered multi-token queries', () => {
    const res = engine.search({ query: 'Logistics Manthan' });
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0]?.company.name).toContain('Manthan Logistics');
  });

  it('handles merged compound queries without spaces', () => {
    const res = engine.search({ query: 'bluepeakchemicals' });
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0]?.company.name).toContain('Bluepeak Chemicals');
  });

  it('handles prefix and partial queries cleanly', () => {
    const prefix = engine.search({ query: 'Zephyrus Elec' });
    expect(prefix.results.some((r) => r.company.name.includes('Zephyrus Electricals'))).toBe(true);
    expect(prefix.results[0]?.company.name).toContain('Zephyrus Electricals');
  });
});

describe('filters, sorting, edge cases, and noise rejection', () => {
  it('applies state and status filters independently and together before results return', () => {
    const all = engine.search({ query: 'Manthan Logistics Private Limited' });
    const byState = engine.search({
      query: 'Manthan Logistics Private Limited',
      filters: { state: 'Telangana' },
    });
    expect(byState.unfilteredTotal).toBe(all.results.length);
    expect(byState.results.every((r) => r.company.state === 'Telangana')).toBe(true);

    const byBoth = engine.search({
      query: 'Manthan',
      filters: { state: 'Karnataka', status: 'Active' },
    });
    expect(
      byBoth.results.every((r) => r.company.state === 'Karnataka' && r.company.status === 'Active'),
    ).toBe(true);
  });

  it('ignores invalid state/status filter values gracefully', () => {
    const res = engine.search({
      query: '',
      filters: { state: 'Atlantis', status: 'Imaginary' },
    });
    expect(res.appliedFilters).toEqual({ state: null, status: null });
    expect(res.results).toHaveLength(600);
  });

  it('supports alphabetical sorting ascending and descending', () => {
    const asc = engine.search({ query: '', sort: 'name_asc' });
    const desc = engine.search({ query: '', sort: 'name_desc' });
    expect(asc.results).toHaveLength(600);
    expect(asc.results[0]!.company.name <= asc.results[1]!.company.name).toBe(true);
    expect(desc.results[0]!.company.name >= desc.results[1]!.company.name).toBe(true);
  });

  it('rejects unrelated gibberish and non-existent companies cleanly', () => {
    const negatives = ['zxqwvbnm', 'Infosys Limited', 'Reliance Industries', 'Tata Consultancy'];
    for (const q of negatives) {
      const res = engine.search({ query: q });
      expect(res.results, `negative query=${q}`).toHaveLength(0);
    }
  });

  it('rejects fuzzy noise on single- and two-character queries', () => {
    const single = engine.search({ query: 'z' });
    expect(single.results.every((r) => r.match.isApproximate === false)).toBe(true);
    expect(single.results.every((r) => r.match.matchedText.toLowerCase().startsWith('z'))).toBe(
      true,
    );
  });

  it('handles empty, whitespace-only, punctuation-only, and over-long queries safely', () => {
    expect(engine.search({ query: '   ' }).isEmptyQuery).toBe(true);
    expect(engine.search({ query: '   ' }).isInvalidQuery).toBe(false);

    const punct = engine.search({ query: '!!!???' });
    expect(punct.isEmptyQuery).toBe(false);
    expect(punct.isInvalidQuery).toBe(true);
    expect(punct.results).toHaveLength(0);

    const longQuery = 'Manthan '.repeat(50);
    const res = engine.search({ query: longQuery });
    expect(res.wasTruncated).toBe(true);
    expect(res.originalQueryLength).toBe(longQuery.length);
    expect(res.query.length).toBeLessThanOrEqual(MAX_QUERY_LENGTH);
  });

  it('returns zero results and no dead-end suggestions for legal-suffix-only queries', () => {
    for (const q of ['Private Limited', 'Pvt Ltd', 'Limited', 'private']) {
      const res = engine.search({ query: q });
      expect(res.results, `query=${q}`).toHaveLength(0);
      expect(res.suggestions, `suggestions for ${q}`).toHaveLength(0);
    }
  });

  it('treats unknown trailing words consistently across brands regardless of frequency', () => {
    const a = engine.search({ query: 'Bluepeak Trading Mumbai' });
    const b = engine.search({ query: 'Manthan Logistics Delhi' });
    expect(a.results).toHaveLength(0);
    expect(b.results).toHaveLength(0);
  });

  it('prunes noisy Tier 11 partial fallbacks when full-query matches exist', () => {
    const res = engine.search({ query: 'bluepeak logstics' });
    expect(res.results.length).toBeLessThanOrEqual(3);
    expect(res.results[0]?.company.name).toBe('Bluepeak Logistics India Private Limited');
    expect(res.results[0]?.match.tier).toBe(10);
  });

  it('produces conservative suggestions for close misspellings and none for gibberish', () => {
    const close = engine.search({ query: 'Manthaan Logstic' });
    if (close.results.length === 0) {
      expect(close.suggestions.length).toBeGreaterThan(0);
    }
    const gibberish = engine.search({ query: 'qqqqwwwwzzzz' });
    expect(gibberish.results).toHaveLength(0);
    expect(gibberish.suggestions).toHaveLength(0);
  });

  it('is strictly deterministic across repeated invocations', () => {
    const r1 = engine.search({ query: 'Bluepeak' });
    const r2 = engine.search({ query: 'Bluepeak' });
    expect(r1.results.map((r) => r.company.company_number)).toEqual(
      r2.results.map((r) => r.company.company_number),
    );
  });
});
