import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import companiesData from '../data/companies.json';
import datasetMeta from '../data/dataset-meta.json';
import {
  MAX_QUERY_LENGTH,
  clampQuery,
  createSearchEngine,
  matchesFilters,
  type SearchResponse,
  type SortMode,
} from '../lib/search/index.ts';
import type { CompanyRecord } from '../types/company.ts';

export const PAGE_SIZE = 20;
const DEBOUNCE_MS = 120;

const VALID_SORT_MODES = new Set<SortMode>(['relevance', 'name_asc', 'name_desc']);

const VALID_STATES = new Set<string>(datasetMeta.states);
const VALID_STATUSES = new Set<string>(datasetMeta.statuses);

/** Lazy singleton search index — initialized once on first search/filter/browse, never on keystrokes. */
let cachedSearchEngine: ReturnType<typeof createSearchEngine> | null = null;
function getSearchEngine(): ReturnType<typeof createSearchEngine> {
  if (cachedSearchEngine === null) {
    cachedSearchEngine = createSearchEngine(companiesData as CompanyRecord[]);
  }
  return cachedSearchEngine;
}

const WELCOME_RESPONSE: SearchResponse = {
  query: '',
  originalQueryLength: 0,
  wasTruncated: false,
  isEmptyQuery: true,
  isInvalidQuery: false,
  appliedFilters: { state: null, status: null },
  results: [],
  unfilteredTotal: datasetMeta.totalRecords,
  suggestions: [],
  durationMs: 0,
};

export interface ExampleQuery {
  label: string;
  query: string;
  hint: string;
}

/** Real example queries derived directly from data/companies.csv. */
export const EXAMPLE_QUERIES: readonly ExampleQuery[] = [
  { label: 'Manthan Logistics', query: 'Manthan Logistics', hint: 'Multiple entities' },
  { label: 'Everline Foods Pvt Ltd', query: 'Everline Foods Pvt Ltd', hint: 'Former name' },
  { label: 'Chnadika Textiles', query: 'Chnadika Textiles', hint: 'Spelling mistake' },
  { label: 'Girnar Infra India', query: 'Girnar Infra India', hint: '(India) format' },
  { label: 'U63241UP2023PTC100000', query: 'U63241UP2023PTC100000', hint: 'Exact CIN' },
];

interface UrlState {
  rawQuery: string;
  state: string | null;
  status: string | null;
  sort: SortMode;
}

function readUrlState(): UrlState {
  if (typeof window === 'undefined') {
    return { rawQuery: '', state: null, status: null, sort: 'relevance' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawQuery = params.get('q') ?? '';
  const rawState = params.get('state') ?? '';
  const rawStatus = params.get('status') ?? '';
  const rawSort = params.get('sort') as SortMode;

  const state = VALID_STATES.has(rawState) ? rawState : null;
  const status = VALID_STATUSES.has(rawStatus) ? rawStatus : null;
  const sort: SortMode = VALID_SORT_MODES.has(rawSort) ? rawSort : 'relevance';

  return { rawQuery, state, status, sort };
}

function buildSearchUrl(next: {
  query: string;
  state: string | null;
  status: string | null;
  sort: SortMode;
}): string {
  const params = new URLSearchParams();
  if (next.query.length > 0) params.set('q', next.query);
  if (next.state !== null) params.set('state', next.state);
  if (next.status !== null) params.set('status', next.status);
  if (next.sort !== 'relevance') params.set('sort', next.sort);

  const qs = params.toString();
  const basePath = window.location.pathname;
  return qs ? `${basePath}?${qs}` : basePath;
}

export function useCompanySearch() {
  const initialUrl = useMemo(() => readUrlState(), []);
  const initialClamped = clampQuery(initialUrl.rawQuery);

  const [inputValue, setInputValue] = useState<string>(initialClamped.value);
  const [activeQuery, setActiveQuery] = useState<string>(initialClamped.value);
  const [inputTruncatedLength, setInputTruncatedLength] = useState<number | null>(
    initialClamped.wasTruncated ? initialClamped.originalLength : null,
  );
  const [stateFilter, setStateFilter] = useState<string | null>(initialUrl.state);
  const [statusFilter, setStatusFilter] = useState<string | null>(initialUrl.status);
  const [sortMode, setSortMode] = useState<SortMode>(initialUrl.sort);
  const [isBrowsingAll, setIsBrowsingAll] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncUrl = useCallback(
    (
      next: { query: string; state: string | null; status: string | null; sort: SortMode },
      mode: 'push' | 'replace',
    ) => {
      if (typeof window === 'undefined') return;
      const targetUrl = buildSearchUrl(next);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (targetUrl === currentUrl) return;
      if (mode === 'push') {
        window.history.pushState(null, '', targetUrl);
      } else {
        window.history.replaceState(null, '', targetUrl);
      }
    },
    [],
  );

  // Restore state on browser back / forward navigation.
  useEffect(() => {
    const handlePopState = () => {
      if (debounceRef.current !== null) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      const next = readUrlState();
      const clamped = clampQuery(next.rawQuery);
      setInputValue(clamped.value);
      setActiveQuery(clamped.value);
      setInputTruncatedLength(clamped.wasTruncated ? clamped.originalLength : null);
      setStateFilter(next.state);
      setStatusFilter(next.status);
      setSortMode(next.sort);
      setCurrentPage(1);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Clean up pending debounce timer on unmount.
  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const handleInputChange = useCallback(
    (rawValue: string) => {
      const clamped = clampQuery(rawValue);
      setInputValue(clamped.value);
      setInputTruncatedLength(clamped.wasTruncated ? clamped.originalLength : null);
      setIsBrowsingAll(false);

      if (debounceRef.current !== null) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        setActiveQuery(clamped.value);
        setCurrentPage(1);
        syncUrl(
          { query: clamped.value, state: stateFilter, status: statusFilter, sort: sortMode },
          'replace',
        );
      }, DEBOUNCE_MS);
    },
    [sortMode, stateFilter, statusFilter, syncUrl],
  );

  const submitQuery = useCallback(
    (overrideQuery?: string) => {
      if (debounceRef.current !== null) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      const raw = overrideQuery ?? inputValue;
      const clamped = clampQuery(raw);
      setInputValue(clamped.value);
      setActiveQuery(clamped.value);
      setInputTruncatedLength(clamped.wasTruncated ? clamped.originalLength : null);
      setIsBrowsingAll(false);
      setCurrentPage(1);
      syncUrl(
        { query: clamped.value, state: stateFilter, status: statusFilter, sort: sortMode },
        'push',
      );
    },
    [inputValue, sortMode, stateFilter, statusFilter, syncUrl],
  );

  const clearQuery = useCallback(() => {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setInputValue('');
    setActiveQuery('');
    setInputTruncatedLength(null);
    setIsBrowsingAll(false);
    setCurrentPage(1);
    syncUrl({ query: '', state: stateFilter, status: statusFilter, sort: sortMode }, 'push');
  }, [sortMode, stateFilter, statusFilter, syncUrl]);

  const updateStateFilter = useCallback(
    (nextState: string | null) => {
      const valid = nextState && VALID_STATES.has(nextState) ? nextState : null;
      setStateFilter(valid);
      setCurrentPage(1);
      syncUrl({ query: activeQuery, state: valid, status: statusFilter, sort: sortMode }, 'push');
    },
    [activeQuery, sortMode, statusFilter, syncUrl],
  );

  const updateStatusFilter = useCallback(
    (nextStatus: string | null) => {
      const valid = nextStatus && VALID_STATUSES.has(nextStatus) ? nextStatus : null;
      setStatusFilter(valid);
      setCurrentPage(1);
      syncUrl({ query: activeQuery, state: stateFilter, status: valid, sort: sortMode }, 'push');
    },
    [activeQuery, sortMode, stateFilter, syncUrl],
  );

  const clearFilters = useCallback(() => {
    setStateFilter(null);
    setStatusFilter(null);
    setCurrentPage(1);
    syncUrl({ query: activeQuery, state: null, status: null, sort: sortMode }, 'push');
  }, [activeQuery, sortMode, syncUrl]);

  const updateSortMode = useCallback(
    (nextSort: SortMode) => {
      setSortMode(nextSort);
      setCurrentPage(1);
      syncUrl(
        { query: activeQuery, state: stateFilter, status: statusFilter, sort: nextSort },
        'push',
      );
    },
    [activeQuery, stateFilter, statusFilter, syncUrl],
  );

  const browseAll = useCallback(() => {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setInputValue('');
    setActiveQuery('');
    setInputTruncatedLength(null);
    setIsBrowsingAll(true);
    setCurrentPage(1);
    syncUrl({ query: '', state: stateFilter, status: statusFilter, sort: sortMode }, 'push');
  }, [sortMode, stateFilter, statusFilter, syncUrl]);

  const hasActiveFilters = stateFilter !== null || statusFilter !== null;
  const isIdleWelcome = activeQuery.trim().length === 0 && !hasActiveFilters && !isBrowsingAll;

  // Defer index construction and sorting until the user actually searches, filters, or browses.
  // When active, run search once without filters to compute truthful cross-filtered facet counts.
  const { response, stateFacetCounts, statusFacetCounts } = useMemo(() => {
    if (isIdleWelcome) {
      return {
        response: WELCOME_RESPONSE,
        stateFacetCounts: datasetMeta.stateCounts as Record<string, number>,
        statusFacetCounts: datasetMeta.statusCounts as Record<string, number>,
      };
    }

    const engine = getSearchEngine();
    const baseResponse: SearchResponse = engine.search({
      query: activeQuery,
      filters: {},
      sort: sortMode,
    });

    const appliedFilters = { state: stateFilter, status: statusFilter };
    const nextStateCounts: Record<string, number> = {};
    const nextStatusCounts: Record<string, number> = {};
    const filtered = [];

    for (const state of engine.states) {
      nextStateCounts[state] = 0;
    }
    for (const status of engine.statuses) {
      nextStatusCounts[status] = 0;
    }

    for (const item of baseResponse.results) {
      const matchState = stateFilter === null || item.company.state === stateFilter;
      const matchStatus = statusFilter === null || item.company.status === statusFilter;

      // Cross-filtered facet counts: each dropdown reflects the query + the *other* active filter.
      if (matchStatus) {
        nextStateCounts[item.company.state] = (nextStateCounts[item.company.state] ?? 0) + 1;
      }
      if (matchState) {
        nextStatusCounts[item.company.status] = (nextStatusCounts[item.company.status] ?? 0) + 1;
      }
      if (matchesFilters(item.company, appliedFilters)) {
        filtered.push(item);
      }
    }

    const finalResponse: SearchResponse = {
      ...baseResponse,
      appliedFilters,
      results: filtered,
      unfilteredTotal: baseResponse.results.length,
    };

    return {
      response: finalResponse,
      stateFacetCounts: nextStateCounts,
      statusFacetCounts: nextStatusCounts,
    };
  }, [activeQuery, isIdleWelcome, sortMode, stateFilter, statusFilter]);

  const showInitialWelcome =
    response.isEmptyQuery && !hasActiveFilters && !isBrowsingAll && !response.isInvalidQuery;

  const totalResults = response.results.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedResults = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return response.results.slice(start, start + PAGE_SIZE);
  }, [response.results, safePage]);

  // Count duplicate exact registered names inside the current full result set to aid disambiguation.
  const duplicateNameCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of response.results) {
      const key = item.company.name.toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [response.results]);

  return {
    meta: datasetMeta,
    states: datasetMeta.states,
    statuses: datasetMeta.statuses,
    stateFacetCounts,
    statusFacetCounts,
    maxQueryLength: MAX_QUERY_LENGTH,
    inputValue,
    activeQuery,
    inputTruncatedLength,
    stateFilter,
    statusFilter,
    sortMode,
    hasActiveFilters,
    showInitialWelcome,
    isBrowsingAll,
    response,
    paginatedResults,
    duplicateNameCounts,
    currentPage: safePage,
    totalPages,
    pageSize: PAGE_SIZE,
    setCurrentPage,
    handleInputChange,
    submitQuery,
    clearQuery,
    updateStateFilter,
    updateStatusFilter,
    clearFilters,
    updateSortMode,
    browseAll,
  };
}
