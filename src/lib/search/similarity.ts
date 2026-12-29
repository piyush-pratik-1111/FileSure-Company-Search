/**
 * Lightweight edit-distance and IDF-weighted token similarity utilities.
 * Uses optimal string alignment (restricted Damerau-Levenshtein) so adjacent
 * character transpositions count as a single edit (cost 1).
 */

/**
 * Compute optimal string alignment (Damerau-Levenshtein) distance between two strings.
 * When `maxDistance` is supplied, exits early returning `maxDistance + 1` once exceeded.
 */
export function damerauLevenshtein(a: string, b: string, maxDistance?: number): number {
  const lenA = a.length;
  const lenB = b.length;

  if (a === b) return 0;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;
  if (maxDistance !== undefined && Math.abs(lenA - lenB) > maxDistance) {
    return maxDistance + 1;
  }

  const dp: number[][] = Array.from({ length: lenA + 1 }, () =>
    new Array<number>(lenB + 1).fill(0),
  );

  for (let i = 0; i <= lenA; i += 1) {
    const row = dp[i];
    if (row) row[0] = i;
  }
  const firstRow = dp[0];
  if (firstRow) {
    for (let j = 0; j <= lenB; j += 1) {
      firstRow[j] = j;
    }
  }

  for (let i = 1; i <= lenA; i += 1) {
    let rowMin = Number.POSITIVE_INFINITY;
    const row = dp[i];
    const prevRow = dp[i - 1];
    const prevPrevRow = i > 1 ? dp[i - 2] : undefined;
    if (!row || !prevRow) continue;

    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const deletion = (prevRow[j] ?? 0) + 1;
      const insertion = (row[j - 1] ?? 0) + 1;
      const substitution = (prevRow[j - 1] ?? 0) + cost;

      let best = Math.min(deletion, insertion, substitution);

      if (
        i > 1 &&
        j > 1 &&
        prevPrevRow !== undefined &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        best = Math.min(best, (prevPrevRow[j - 2] ?? 0) + 1);
      }

      row[j] = best;
      if (best < rowMin) rowMin = best;
    }

    if (maxDistance !== undefined && rowMin > maxDistance) {
      return maxDistance + 1;
    }
  }

  return dp[lenA]?.[lenB] ?? Math.max(lenA, lenB);
}

/** Normalized similarity in [0, 1] using Damerau-Levenshtein distance. */
export function stringSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - damerauLevenshtein(a, b) / maxLen;
}

/** Maximum allowed single-token edit distance scaled conservatively by token length. */
export function maxTokenEditDistance(tokenLength: number): number {
  if (tokenLength <= 2) return 0;
  if (tokenLength <= 4) return 1;
  if (tokenLength <= 8) return 2;
  return 3;
}

export interface TokenAlignmentResult {
  /** Fraction of query tokens matched exactly (0..1). */
  exactCoverage: number;
  /** Fraction of query tokens matched fuzzily or exactly (0..1). */
  fuzzyCoverage: number;
  /** IDF-weighted fraction of query tokens matched (0..1). */
  weightedCoverage: number;
  /** Fraction of target tokens covered by the query (0..1). */
  targetCoverage: number;
  /** True if every query token matched exactly (in any order). */
  allExact: boolean;
  /** True if every query token matched at least via prefix or conservative fuzzy distance. */
  allMatched: boolean;
  /** Number of exact prefix matches (non-identical). */
  prefixMatches: number;
  /** Sum of edit distances across matched tokens. */
  totalEditDistance: number;
  /** Average similarity of matched query tokens (0..1). */
  avgTokenSimilarity: number;
  /** Maximum single-token edit distance used. */
  maxEditUsed: number;
  /** Target tokens that reliably matched (for safe highlighting). */
  matchedTargetTokens: string[];
  /** True if the highest-IDF query token matched (helps reject sector-only false positives). */
  matchedMostDistinctiveQueryToken: boolean;
}

/**
 * Align query tokens against target tokens (order-independent, one-to-one greedy best match).
 * Uses dynamic IDF weights so rare brand stems dominate over generic sector/legal tokens.
 */
export function alignTokens(
  queryTokens: string[],
  targetTokens: string[],
  tokenIdf: Map<string, number>,
): TokenAlignmentResult {
  if (queryTokens.length === 0 || targetTokens.length === 0) {
    return {
      exactCoverage: 0,
      fuzzyCoverage: 0,
      weightedCoverage: 0,
      targetCoverage: 0,
      allExact: false,
      allMatched: false,
      prefixMatches: 0,
      totalEditDistance: 0,
      avgTokenSimilarity: 0,
      maxEditUsed: 0,
      matchedTargetTokens: [],
      matchedMostDistinctiveQueryToken: false,
    };
  }

  const usedTargetIndices = new Set<number>();
  const matchedTargetTokens: string[] = [];

  let exactCount = 0;
  let fuzzyCount = 0;
  let prefixMatches = 0;
  let totalWeight = 0;
  let matchedWeight = 0;
  let totalEditDistance = 0;
  let similaritySum = 0;
  let maxEditUsed = 0;

  // Dynamic unknown-token IDF: strictly above the rarest corpus token so unknown words
  // (e.g. "Infosys", "Mumbai", "Delhi") are treated consistently regardless of brand frequency.
  let maxCorpusIdf = 1.5;
  for (const val of tokenIdf.values()) {
    if (val > maxCorpusIdf) maxCorpusIdf = val;
  }
  const unknownTokenIdf = maxCorpusIdf + 0.5;

  // Identify the highest-IDF query token (if unknown token, treat as distinctive).
  let topIdf = -1;
  let topTokenIdx = 0;
  for (let qi = 0; qi < queryTokens.length; qi += 1) {
    const qt = queryTokens[qi];
    if (!qt) continue;
    const w = tokenIdf.get(qt) ?? unknownTokenIdf;
    if (w > topIdf) {
      topIdf = w;
      topTokenIdx = qi;
    }
  }
  let matchedMostDistinctiveQueryToken = false;

  // Match longer / higher-IDF query tokens first for clean greedy assignment.
  const order = queryTokens
    .map((token, idx) => ({ token, idx, weight: tokenIdf.get(token) ?? unknownTokenIdf }))
    .sort((a, b) => b.weight - a.weight || b.token.length - a.token.length);

  for (const { token: qt, idx: qi, weight } of order) {
    totalWeight += weight;
    const maxDist = maxTokenEditDistance(qt.length);

    let bestTargetIdx = -1;
    let bestType: 'exact' | 'prefix' | 'fuzzy' | 'none' = 'none';
    let bestSim = 0;
    let bestDist = maxDist + 1;

    for (let ti = 0; ti < targetTokens.length; ti += 1) {
      if (usedTargetIndices.has(ti)) continue;
      const tt = targetTokens[ti];
      if (!tt) continue;

      if (qt === tt) {
        bestTargetIdx = ti;
        bestType = 'exact';
        bestSim = 1;
        bestDist = 0;
        break;
      }

      // Prefix match for queries of length >= 2 (avoid 1-char prefix flooding)
      if (qt.length >= 2 && tt.startsWith(qt)) {
        const prefixSim = 0.85 + 0.12 * (qt.length / tt.length);
        if (bestType !== 'prefix' || prefixSim > bestSim) {
          bestTargetIdx = ti;
          bestType = 'prefix';
          bestSim = prefixSim;
          bestDist = 0;
        }
        continue;
      }

      if (bestType === 'prefix') continue;

      if (maxDist > 0) {
        const dist = damerauLevenshtein(qt, tt, maxDist);
        if (dist <= maxDist) {
          const maxLen = Math.max(qt.length, tt.length);
          const sim = 1 - dist / maxLen;
          // Require stronger similarity for short tokens to suppress noise
          const minSim = qt.length <= 4 ? 0.7 : 0.62;
          if (sim >= minSim && (dist < bestDist || (dist === bestDist && sim > bestSim))) {
            bestTargetIdx = ti;
            bestType = 'fuzzy';
            bestSim = sim;
            bestDist = dist;
          }
        }
      }
    }

    if (bestTargetIdx !== -1 && bestType !== 'none') {
      usedTargetIndices.add(bestTargetIdx);
      const matchedTarget = targetTokens[bestTargetIdx];
      if (matchedTarget) matchedTargetTokens.push(matchedTarget);

      fuzzyCount += 1;
      matchedWeight += weight * bestSim;
      similaritySum += bestSim;
      totalEditDistance += bestDist;
      if (bestDist > maxEditUsed) maxEditUsed = bestDist;
      if (bestType === 'exact') exactCount += 1;
      if (bestType === 'prefix') prefixMatches += 1;
      if (qi === topTokenIdx) matchedMostDistinctiveQueryToken = true;
    }
  }

  return {
    exactCoverage: exactCount / queryTokens.length,
    fuzzyCoverage: fuzzyCount / queryTokens.length,
    weightedCoverage: totalWeight > 0 ? matchedWeight / totalWeight : 0,
    targetCoverage: usedTargetIndices.size / targetTokens.length,
    allExact: exactCount === queryTokens.length,
    allMatched: fuzzyCount === queryTokens.length,
    prefixMatches,
    totalEditDistance,
    avgTokenSimilarity: fuzzyCount > 0 ? similaritySum / fuzzyCount : 0,
    maxEditUsed,
    matchedTargetTokens,
    matchedMostDistinctiveQueryToken,
  };
}
