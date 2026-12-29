import type { CompanyRecord } from '../../types/company.ts';
import { createSearchIndex } from './build-index.ts';
import { matchesFilters, validateFilters } from './filters.ts';
import { clampQuery, cleanWhitespace, hasSearchableContent } from './normalize.ts';
import { rankCandidates, sortResults } from './rank.ts';
import { generateSuggestions } from './suggestions.ts';
import {
  MAX_QUERY_LENGTH,
  type SearchIndex,
  type SearchOptions,
  type SearchResponse,
  type SearchResult,
  type SortMode,
} from './types.ts';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/**
 * Execute a full search pipeline against a pre-built SearchIndex:
 *   1. Clamp query to MAX_QUERY_LENGTH (visibly reported)
 *   2. Validate state/status filters against actual dataset facets
 *   3. Retrieve and rank candidates (or browse all if query is empty)
 *   4. Apply state/status filters BEFORE pagination
 *   5. Apply deterministic sorting (relevance or alphabetical)
 *   6. Generate conservative recovery suggestions when results are empty
 */
export function searchCompanies(index: SearchIndex, options: SearchOptions): SearchResponse {
  const start = nowMs();
  const clamped = clampQuery(options.query);
  const cleanedQuery = cleanWhitespace(clamped.value);
  const hasContent = hasSearchableContent(cleanedQuery);
  const isInvalidQuery = cleanedQuery.length > 0 && !hasContent;
  const isEmptyQuery = cleanedQuery.length === 0;
  const sort: SortMode = options.sort ?? 'relevance';
  const appliedFilters = validateFilters(options.filters, index.stateSet, index.statusSet);

  let unfilteredResults: SearchResult[];

  if (isEmptyQuery) {
    unfilteredResults = index.indexed.map((entry) => ({
      company: entry.record,
      match: {
        field: 'browse',
        type: 'browse',
        tier: 0,
        score: 0,
        matchedText: entry.record.name,
        isFormerNameMatch: false,
        isApproximate: false,
        explanation: '',
        matchedTokens: [],
      },
    }));
  } else if (isInvalidQuery) {
    unfilteredResults = [];
  } else {
    unfilteredResults = rankCandidates(cleanedQuery, index);
  }

  const filteredResults =
    appliedFilters.state !== null || appliedFilters.status !== null
      ? unfilteredResults.filter((res) => matchesFilters(res.company, appliedFilters))
      : unfilteredResults;

  const effectiveSort: SortMode = isEmptyQuery && sort === 'relevance' ? 'name_asc' : sort;
  const sortedResults = sortResults(filteredResults, effectiveSort);

  const suggestions =
    !isEmptyQuery && !isInvalidQuery && sortedResults.length === 0
      ? generateSuggestions(cleanedQuery, index)
      : [];

  return {
    query: cleanedQuery,
    originalQueryLength: clamped.originalLength,
    wasTruncated: clamped.wasTruncated,
    isEmptyQuery,
    isInvalidQuery,
    appliedFilters,
    results: sortedResults,
    unfilteredTotal: unfilteredResults.length,
    suggestions,
    durationMs: nowMs() - start,
  };
}

/** Convenience wrapper initializing the search index once per dataset lifecycle. */
export function createSearchEngine(records: CompanyRecord[]) {
  const index = createSearchIndex(records);
  return {
    index,
    search: (options: SearchOptions): SearchResponse => searchCompanies(index, options),
    states: index.states,
    statuses: index.statuses,
  };
}

export { createSearchIndex } from './build-index.ts';
export { filterRecords, matchesFilters, validateFilters } from './filters.ts';
export {
  cleanWhitespace,
  clampQuery,
  compareStringsDeterministic,
  isFullCinFormat,
  isIdentifierLikeQuery,
  normalizeCin,
  normalizeName,
  stripPunctuation,
} from './normalize.ts';
export { rankCandidates, sortResults } from './rank.ts';
export { alignTokens, damerauLevenshtein, stringSimilarity } from './similarity.ts';
export { generateSuggestions } from './suggestions.ts';
export { MAX_QUERY_LENGTH };
export type {
  IndexedCompany,
  MatchField,
  MatchType,
  NormalizedName,
  SearchFilters,
  SearchIndex,
  SearchMatchMetadata,
  SearchOptions,
  SearchResponse,
  SearchResult,
  SearchSuggestion,
  SortMode,
} from './types.ts';
