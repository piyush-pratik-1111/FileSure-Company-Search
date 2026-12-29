import {
  cleanWhitespace,
  compareStringsDeterministic,
  isIdentifierLikeQuery,
  normalizeCin,
  normalizeName,
} from './normalize.ts';
import { alignTokens, damerauLevenshtein, stringSimilarity } from './similarity.ts';
import type {
  IndexedCompany,
  NormalizedName,
  SearchIndex,
  SearchMatchMetadata,
  SearchResult,
  SortMode,
} from './types.ts';

/**
 * Deterministic hybrid ranking engine.
 *
 * Tier hierarchy (lower tier = higher priority):
 *   1: Exact company number (CIN)
 *   2: Exact current registered name (case/whitespace insensitive)
 *   3: Normalized exact current name (punctuation & legal suffix equivalence)
 *   4: Exact former registered name (case/whitespace insensitive)
 *   5: Normalized exact former name (punctuation & legal suffix equivalence)
 *   6: Conservative company number prefix/segment or near-exact typo (dist <= 2)
 *   7: Core exact match (all non-suffix tokens match identically, order-independent)
 *   8: Strong prefix or multi-token match (exact/prefix coverage)
 *   9: Strong partial match (substring or strong distinctive-token match)
 *  10: High-confidence fuzzy match (small edit distance, strong IDF coverage)
 *  11: Lower-confidence relevant fuzzy match (still strictly above noise floor)
 *
 * Active status NEVER receives a ranking bonus over inactive companies.
 */

const LEGAL_STOPWORDS = new Set(['private', 'limited', 'pvt', 'ltd', 'llp', 'opc']);

function isBetterCandidate(a: SearchMatchMetadata, b: SearchMatchMetadata): boolean {
  if (a.tier !== b.tier) return a.tier < b.tier;
  if (Math.abs(a.score - b.score) > 1e-9) return a.score > b.score;
  const fieldRank = (f: SearchMatchMetadata['field']): number => {
    if (f === 'company_number') return 0;
    if (f === 'name') return 1;
    if (f === 'old_name') return 2;
    return 3;
  };
  return fieldRank(a.field) < fieldRank(b.field);
}

function recordMatch(
  bestByCin: Map<string, SearchResult>,
  entry: IndexedCompany,
  match: SearchMatchMetadata,
): void {
  const existing = bestByCin.get(entry.cinNormalized);
  if (!existing || isBetterCandidate(match, existing.match)) {
    bestByCin.set(entry.cinNormalized, {
      company: entry.record,
      match,
    });
  }
}

function evaluateNameField(
  queryNorm: NormalizedName,
  queryCompact: string,
  targetNorm: NormalizedName,
  originalText: string,
  field: 'name' | 'old_name',
  tokenIdf: Map<string, number>,
  isFuseCandidate: boolean,
): SearchMatchMetadata | null {
  const isFormer = field === 'old_name';
  const fieldBonus = isFormer ? 0 : 0.05;

  // Query tokens excluding generic legal suffix words when user provided meaningful words too.
  const meaningfulQueryTokens = queryNorm.coreTokens.filter((t) => !LEGAL_STOPWORDS.has(t));
  // Queries consisting solely of legal suffix words (e.g. "Private Limited", "Pvt Ltd")
  // match nearly every record ambiguously and have no distinguishing entity term.
  if (meaningfulQueryTokens.length === 0) {
    return null;
  }
  const effectiveQueryTokens = meaningfulQueryTokens;
  const queryCoreStr = queryNorm.core;
  const singleCharQuery = queryNorm.normalized.length === 1;
  const shortQuery = queryNorm.normalized.length <= 2;

  // 2 / 4: Exact raw match (case & whitespace insensitive)
  if (queryNorm.exactLower === targetNorm.exactLower) {
    return {
      field,
      type: isFormer ? 'exact_old_name' : 'exact_name',
      tier: isFormer ? 4 : 2,
      score: 100,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer ? 'Exact former name match' : 'Exact registered name',
      matchedTokens: targetNorm.tokens,
      editDistance: 0,
    };
  }

  // 3 / 5: Normalized exact match (punctuation & legal suffix equivalence)
  if (queryNorm.normalized === targetNorm.normalized) {
    return {
      field,
      type: isFormer ? 'normalized_old_name' : 'normalized_name',
      tier: isFormer ? 5 : 3,
      score: 98,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer
        ? 'Former name match (normalized)'
        : 'Registered name match (normalized)',
      matchedTokens: targetNorm.tokens,
      editDistance: 0,
    };
  }

  // Single-character query: strict word-start prefix only (no fuzzy noise).
  if (singleCharQuery) {
    const ch = queryNorm.normalized;
    if (targetNorm.core.startsWith(ch)) {
      return {
        field,
        type: 'strong_prefix',
        tier: 8,
        score: 70 + fieldBonus,
        matchedText: originalText,
        isFormerNameMatch: isFormer,
        isApproximate: false,
        explanation: isFormer ? 'Former name starts with query' : 'Starts with query',
        matchedTokens: targetNorm.coreTokens.filter((t) => t.startsWith(ch)),
      };
    }
    return null;
  }

  // Compact whitespace-removed equality (e.g., "bluepeaktrading" == "bluepeak trading")
  const targetCoreCompact = targetNorm.core.replace(/\s+/g, '');
  if (queryCompact.length >= 6 && queryCompact === targetCoreCompact) {
    return {
      field,
      type: 'core_exact',
      tier: 7,
      score: 92 + fieldBonus,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer ? 'Former name match' : 'Exact core name match',
      matchedTokens: targetNorm.coreTokens,
      editDistance: 0,
    };
  }

  // 7: Exact core name match (same words after stripping legal suffix, even reordered)
  if (queryCoreStr === targetNorm.core) {
    return {
      field,
      type: 'core_exact',
      tier: 7,
      score: 95 + fieldBonus,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer ? 'Former name match' : 'Exact core name match',
      matchedTokens: targetNorm.coreTokens,
      editDistance: 0,
    };
  }

  // Align query core tokens against target core tokens (with IDF weighting).
  const alignment = alignTokens(effectiveQueryTokens, targetNorm.coreTokens, tokenIdf);

  // Check if all query core tokens are exact matches (handles reordered words & omitted "India")
  if (alignment.allExact && alignment.targetCoverage >= 0.999) {
    return {
      field,
      type: 'core_exact',
      tier: 7,
      score: 93 + fieldBonus,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer ? 'Former name match (reordered)' : 'All words matched',
      matchedTokens: alignment.matchedTargetTokens,
      editDistance: 0,
    };
  }

  // 8: Strong prefix match on core name (e.g. "chandika text", "bluepeak")
  if (
    targetNorm.core.startsWith(queryCoreStr) ||
    targetNorm.normalized.startsWith(queryNorm.normalized)
  ) {
    const lengthRatio = Math.min(1, queryCoreStr.length / Math.max(1, targetNorm.core.length));
    return {
      field,
      type: 'strong_prefix',
      tier: 8,
      score: 80 + 12 * lengthRatio + fieldBonus,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer ? 'Former name match' : 'Name prefix match',
      matchedTokens:
        alignment.matchedTargetTokens.length > 0
          ? alignment.matchedTargetTokens
          : targetNorm.coreTokens.filter(
              (t) => queryCoreStr.includes(t) || t.startsWith(queryCoreStr),
            ),
      editDistance: 0,
    };
  }

  // 8: All meaningful query tokens matched exactly (subset in any order, e.g., "manthan logistics" or "software bluepeak")
  if (alignment.allExact) {
    return {
      field,
      type: 'multi_token',
      tier: 8,
      score: 76 + 14 * alignment.targetCoverage + fieldBonus,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer ? 'Former name match' : 'All terms matched',
      matchedTokens: alignment.matchedTargetTokens,
      editDistance: 0,
    };
  }

  // 8: All meaningful query tokens matched via exact or prefix (no edit distance)
  if (alignment.allMatched && alignment.totalEditDistance === 0 && !shortQuery) {
    return {
      field,
      type: 'multi_token',
      tier: 8,
      score: 72 + 12 * alignment.targetCoverage + 4 * alignment.avgTokenSimilarity + fieldBonus,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer ? 'Former name match' : 'Prefix terms matched',
      matchedTokens: alignment.matchedTargetTokens,
      editDistance: 0,
    };
  }

  // 9: Contiguous substring match inside core name (for queries >= 3 chars)
  if (!shortQuery && queryCoreStr.length >= 3 && targetNorm.core.includes(queryCoreStr)) {
    const lengthRatio = Math.min(1, queryCoreStr.length / Math.max(1, targetNorm.core.length));
    return {
      field,
      type: 'partial',
      tier: 9,
      score: 65 + 15 * lengthRatio + fieldBonus,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: false,
      explanation: isFormer ? 'Former name match' : 'Partial name match',
      matchedTokens: alignment.matchedTargetTokens,
    };
  }

  // Disallow fuzzy matching on very short queries (1-2 chars) to reject noise.
  if (shortQuery) {
    return null;
  }

  // 10: High-confidence fuzzy match where ALL meaningful query tokens aligned cleanly
  if (alignment.allMatched && alignment.matchedMostDistinctiveQueryToken) {
    const maxAvgDist = effectiveQueryTokens.length === 1 ? 2 : 1.5;
    const avgDist = alignment.totalEditDistance / effectiveQueryTokens.length;
    const isHighConfidence =
      avgDist <= maxAvgDist &&
      alignment.avgTokenSimilarity >= 0.72 &&
      alignment.weightedCoverage >= 0.72;

    if (isHighConfidence) {
      return {
        field,
        type: 'fuzzy_high',
        tier: 10,
        score:
          50 +
          22 * alignment.avgTokenSimilarity +
          10 * alignment.targetCoverage -
          2 * alignment.totalEditDistance +
          fieldBonus,
        matchedText: originalText,
        isFormerNameMatch: isFormer,
        isApproximate: true,
        explanation: isFormer ? 'Similar former name' : 'Similar name',
        matchedTokens: alignment.matchedTargetTokens,
        editDistance: alignment.totalEditDistance,
      };
    }

    if (alignment.avgTokenSimilarity >= 0.64) {
      return {
        field,
        type: 'fuzzy_low',
        tier: 11,
        score:
          35 +
          20 * alignment.avgTokenSimilarity +
          8 * alignment.targetCoverage -
          2 * alignment.totalEditDistance +
          fieldBonus,
        matchedText: originalText,
        isFormerNameMatch: isFormer,
        isApproximate: true,
        explanation: isFormer ? 'Similar former name' : 'Similar name',
        matchedTokens: alignment.matchedTargetTokens,
        editDistance: alignment.totalEditDistance,
      };
    }
  }

  // Whole-string Damerau-Levenshtein check for merged/split words or boundary typos (e.g., "bluepeaklogstics").
  const compactMaxDist = queryCompact.length >= 12 ? 3 : queryCompact.length >= 7 ? 2 : 1;
  if (queryCompact.length >= 5) {
    const compactDist = damerauLevenshtein(queryCompact, targetCoreCompact, compactMaxDist);
    if (compactDist <= compactMaxDist) {
      const sim = 1 - compactDist / Math.max(queryCompact.length, targetCoreCompact.length);
      if (sim >= 0.76) {
        return {
          field,
          type: 'fuzzy_high',
          tier: 10,
          score: 52 + 25 * sim - 2 * compactDist + fieldBonus,
          matchedText: originalText,
          isFormerNameMatch: isFormer,
          isApproximate: true,
          explanation: isFormer ? 'Similar former name' : 'Similar name',
          matchedTokens: alignment.matchedTargetTokens,
          editDistance: compactDist,
        };
      }
    }
  }

  // 11: Multi-word partial/fuzzy fallback (requires matching the MOST DISTINCTIVE query token + high IDF coverage)
  // Prevents compact-vocabulary noise where only generic sector words ("Chemicals", "Trading") match!
  if (
    effectiveQueryTokens.length >= 2 &&
    alignment.matchedMostDistinctiveQueryToken &&
    alignment.weightedCoverage >= 0.62 &&
    alignment.fuzzyCoverage >= 0.5 &&
    alignment.avgTokenSimilarity >= 0.72
  ) {
    return {
      field,
      type: 'partial',
      tier: 11,
      score:
        30 +
        20 * alignment.weightedCoverage +
        10 * alignment.targetCoverage +
        5 * alignment.avgTokenSimilarity +
        fieldBonus,
      matchedText: originalText,
      isFormerNameMatch: isFormer,
      isApproximate: alignment.totalEditDistance > 0,
      explanation: isFormer ? 'Similar former name' : 'Partial / similar name',
      matchedTokens: alignment.matchedTargetTokens,
      editDistance: alignment.totalEditDistance,
    };
  }

  // Conservative Fuse.js rescue for edge cases missed by token alignment
  if (isFuseCandidate && queryCompact.length >= 5) {
    const sim = stringSimilarity(queryNorm.core, targetNorm.core);
    if (sim >= 0.72 && (alignment.matchedMostDistinctiveQueryToken || sim >= 0.8)) {
      const dist = damerauLevenshtein(queryNorm.core, targetNorm.core);
      return {
        field,
        type: 'fuzzy_low',
        tier: 11,
        score: 28 + 20 * sim + fieldBonus,
        matchedText: originalText,
        isFormerNameMatch: isFormer,
        isApproximate: true,
        explanation: isFormer ? 'Similar former name' : 'Similar name',
        matchedTokens: alignment.matchedTargetTokens,
        editDistance: dist,
      };
    }
  }

  return null;
}

function evaluateCinCandidates(
  rawQuery: string,
  index: SearchIndex,
  bestByCin: Map<string, SearchResult>,
): boolean {
  const cinQuery = normalizeCin(rawQuery);
  if (cinQuery.length === 0) return false;

  // 1: Exact CIN lookup (always runs, even if query contains hyphens/spaces/lowercase)
  const exact = index.byCin.get(cinQuery);
  if (exact) {
    recordMatch(bestByCin, exact, {
      field: 'company_number',
      type: 'exact_cin',
      tier: 1,
      score: 200,
      matchedText: exact.record.company_number,
      isFormerNameMatch: false,
      isApproximate: false,
      explanation: 'Exact company number',
      matchedTokens: [exact.record.company_number],
      editDistance: 0,
    });
    return true;
  }

  if (!isIdentifierLikeQuery(rawQuery)) return false;

  // Conservative prefix, segment, or near-exact typo matching for identifier queries.
  for (const entry of index.indexed) {
    const cin = entry.cinNormalized;

    // Prefix match (requires >= 6 chars to avoid matching hundreds of CINs on "U63")
    if (cinQuery.length >= 6 && cin.startsWith(cinQuery)) {
      recordMatch(bestByCin, entry, {
        field: 'company_number',
        type: 'prefix_cin',
        tier: 6,
        score: 88 + (cinQuery.length / cin.length) * 10,
        matchedText: entry.record.company_number,
        isFormerNameMatch: false,
        isApproximate: false,
        explanation: 'Matching company number prefix',
        matchedTokens: [cinQuery],
        editDistance: 0,
      });
      continue;
    }

    // Trailing 5+ digits or exact internal segment (e.g. "100000", "PTC100000")
    if (cinQuery.length >= 5 && cin.includes(cinQuery)) {
      const isSuffix = cin.endsWith(cinQuery);
      recordMatch(bestByCin, entry, {
        field: 'company_number',
        type: 'prefix_cin',
        tier: 6,
        score: (isSuffix ? 85 : 80) + (cinQuery.length / cin.length) * 8,
        matchedText: entry.record.company_number,
        isFormerNameMatch: false,
        isApproximate: false,
        explanation: isSuffix
          ? 'Matching company number suffix'
          : 'Matching company number segment',
        matchedTokens: [cinQuery],
        editDistance: 0,
      });
      continue;
    }

    // Conservative CIN typo tolerance: ONLY when query is near full CIN length (>= 15 chars)
    // and edit distance <= 2. Clearly flagged as approximate!
    if (cinQuery.length >= 15) {
      const maxDist = 2;
      const dist = damerauLevenshtein(cinQuery, cin, maxDist);
      if (dist > 0 && dist <= maxDist) {
        recordMatch(bestByCin, entry, {
          field: 'company_number',
          type: 'fuzzy_cin',
          tier: 6,
          score: 82 - dist * 6,
          matchedText: entry.record.company_number,
          isFormerNameMatch: false,
          isApproximate: true,
          explanation: `Similar company number (${dist} char difference)`,
          matchedTokens: [],
          editDistance: dist,
        });
      }
    }
  }

  return bestByCin.size > 0;
}

/**
 * Execute hybrid ranking across the pre-built index (unfiltered).
 * Filtering is applied by the caller BEFORE pagination.
 */
export function rankCandidates(rawQuery: string, index: SearchIndex): SearchResult[] {
  const cleaned = cleanWhitespace(rawQuery);
  if (cleaned.length === 0) return [];

  const bestByCin = new Map<string, SearchResult>();
  const queryNorm = normalizeName(cleaned);
  const queryCompact = queryNorm.core.replace(/\s+/g, '');
  const idLike = isIdentifierLikeQuery(cleaned);

  // Step 1: Exact and conservative CIN matching.
  const hasCinMatch = evaluateCinCandidates(cleaned, index, bestByCin);
  // If user pasted a full exact CIN, return it immediately as the undisputed top match.
  const exactCin = index.byCin.get(normalizeCin(cleaned));
  if (exactCin && bestByCin.has(exactCin.cinNormalized)) {
    const exactResult = bestByCin.get(exactCin.cinNormalized);
    if (exactResult) return [exactResult];
  }
  // For strongly identifier-like queries with conservative CIN hits, return only CIN hits
  // (never mix unrelated company names into a CIN lookup).
  if (idLike && hasCinMatch) {
    return sortResults([...bestByCin.values()], 'relevance');
  }

  // Step 2: Fast Fuse.js candidate set for fuzzy rescue only when the query is bounded
  // (Fuse.js Bitap degrades sharply on very long strings > 40 chars / 200-char pastes)
  // and exact/normalized/core lookup maps haven't already matched cleanly.
  const hasStrongExactHit =
    index.byExactName.has(queryNorm.exactLower) ||
    index.byNormalizedName.has(queryNorm.normalized) ||
    index.byExactOldName.has(queryNorm.exactLower) ||
    index.byNormalizedOldName.has(queryNorm.normalized);

  const fuseHits = new Set<string>();
  const fuseQuery = queryNorm.core || queryNorm.normalized;
  if (
    !idLike &&
    !hasStrongExactHit &&
    fuseQuery.length >= 4 &&
    fuseQuery.length <= 36 &&
    queryNorm.coreTokens.length <= 4
  ) {
    const rawFuse = index.fuse.search(fuseQuery, { limit: 40 });
    for (const hit of rawFuse) {
      if (hit.score !== undefined && hit.score <= 0.42) {
        fuseHits.add(hit.item.cin);
      }
    }
  }

  // Step 3: Evaluate exact/normalized/token/fuzzy matchers on both name and old_name.
  // 600 records evaluate in ~1-3ms with zero missed typos.
  for (const entry of index.indexed) {
    const isFuseCandidate = fuseHits.has(entry.cinNormalized);

    const nameMatch = evaluateNameField(
      queryNorm,
      queryCompact,
      entry.nameNorm,
      entry.record.name,
      'name',
      index.tokenIdf,
      isFuseCandidate,
    );
    if (nameMatch) {
      recordMatch(bestByCin, entry, nameMatch);
    }

    if (entry.oldNameNorm && entry.record.old_name !== null) {
      const oldMatch = evaluateNameField(
        queryNorm,
        queryCompact,
        entry.oldNameNorm,
        entry.record.old_name,
        'old_name',
        index.tokenIdf,
        isFuseCandidate,
      );
      if (oldMatch) {
        recordMatch(bestByCin, entry, oldMatch);
      }
    }
  }

  const allResults = sortResults([...bestByCin.values()], 'relevance');

  // General IR precision rule: when full-query matches exist (tiers 1–10, e.g., both
  // brand and sector matched), prune noisy Tier 11 partial fallbacks that dropped a term
  // (e.g., "bluepeak logstics" -> 1 exact fuzzy hit instead of 25 Bluepeak * partials).
  const hasFullQueryMatch = allResults.some((r) => r.match.tier <= 10);
  if (hasFullQueryMatch) {
    return allResults.filter((r) => !(r.match.tier === 11 && r.match.type === 'partial'));
  }

  return allResults;
}

/**
 * Deterministic sorting supporting relevance and alphabetical modes.
 * Tie-breaks strictly by company_number ascending (never by active status).
 */
export function sortResults(results: SearchResult[], sort: SortMode): SearchResult[] {
  const copy = [...results];
  copy.sort((a, b) => {
    if (sort === 'name_asc') {
      const cmp = compareStringsDeterministic(
        a.company.name.toLowerCase(),
        b.company.name.toLowerCase(),
      );
      if (cmp !== 0) return cmp;
      return compareStringsDeterministic(a.company.company_number, b.company.company_number);
    }

    if (sort === 'name_desc') {
      const cmp = compareStringsDeterministic(
        b.company.name.toLowerCase(),
        a.company.name.toLowerCase(),
      );
      if (cmp !== 0) return cmp;
      return compareStringsDeterministic(a.company.company_number, b.company.company_number);
    }

    // Default: relevance
    if (a.match.tier !== b.match.tier) {
      return a.match.tier - b.match.tier;
    }
    if (Math.abs(a.match.score - b.match.score) > 1e-9) {
      return b.match.score - a.match.score;
    }
    const fieldOrder = (f: SearchMatchMetadata['field']): number => {
      if (f === 'company_number') return 0;
      if (f === 'name') return 1;
      if (f === 'old_name') return 2;
      return 3;
    };
    const fDiff = fieldOrder(a.match.field) - fieldOrder(b.match.field);
    if (fDiff !== 0) return fDiff;
    return compareStringsDeterministic(a.company.company_number, b.company.company_number);
  });
  return copy;
}
