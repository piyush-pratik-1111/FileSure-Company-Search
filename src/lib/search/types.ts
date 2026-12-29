import type { CompanyRecord } from '../../types/company.ts';

export const MAX_QUERY_LENGTH = 200;

export type MatchField = 'company_number' | 'name' | 'old_name' | 'browse';

export type MatchType =
  | 'exact_cin'
  | 'prefix_cin'
  | 'fuzzy_cin'
  | 'exact_name'
  | 'normalized_name'
  | 'exact_old_name'
  | 'normalized_old_name'
  | 'core_exact'
  | 'strong_prefix'
  | 'multi_token'
  | 'partial'
  | 'fuzzy_high'
  | 'fuzzy_low'
  | 'browse';

export type SortMode = 'relevance' | 'name_asc' | 'name_desc';

export interface SearchFilters {
  state?: string | null;
  status?: string | null;
}

export interface SearchOptions {
  query: string;
  filters?: SearchFilters;
  sort?: SortMode;
}

export interface SearchMatchMetadata {
  field: MatchField;
  type: MatchType;
  /** Numeric tier (lower = higher priority). Exposed for testing/benchmarking, not UI % claims. */
  tier: number;
  /** Deterministic intra-tier score (higher = better). */
  score: number;
  /** The exact original string that matched (name, old_name, or company_number). */
  matchedText: string;
  /** True when the result surfaced solely or primarily via its former name. */
  isFormerNameMatch: boolean;
  /** True when the match is approximate (fuzzy) rather than exact/normalized/token. */
  isApproximate: boolean;
  /** Human-readable explanation label (no fabricated percentages). */
  explanation: string;
  /** Normalized tokens from the query that reliably matched the original text (for safe highlighting). */
  matchedTokens: string[];
  /** Edit distance when applicable (e.g. CIN typo or fuzzy match). */
  editDistance?: number;
}

export interface SearchResult {
  company: CompanyRecord;
  match: SearchMatchMetadata;
}

export interface SearchSuggestion {
  query: string;
  reason: 'spelling' | 'former_name' | 'shorter_query';
}

export interface SearchResponse {
  /** Normalized query string used for execution (truncated to MAX_QUERY_LENGTH). */
  query: string;
  /** Original raw query length before truncation. */
  originalQueryLength: number;
  /** True when the input exceeded MAX_QUERY_LENGTH and was clamped. */
  wasTruncated: boolean;
  /** True when input contains no searchable alphanumeric characters (empty or punctuation-only). */
  isEmptyQuery: boolean;
  /** True when input had non-whitespace characters but zero searchable letters/digits (e.g. "@@@"). */
  isInvalidQuery: boolean;
  /** Active validated filters applied. */
  appliedFilters: {
    state: string | null;
    status: string | null;
  };
  /** Final filtered and sorted results (before pagination). */
  results: SearchResult[];
  /** Total count of matching records BEFORE state/status filters were applied. */
  unfilteredTotal: number;
  /** Conservative recovery suggestions (populated primarily when results are empty). */
  suggestions: SearchSuggestion[];
  /** Execution duration in milliseconds (excluding React rendering). */
  durationMs: number;
}

export interface NormalizedName {
  /** Trimmed lowercase original text with collapsed whitespace (punctuation intact). */
  exactLower: string;
  /** Punctuation-cleaned + legal-suffix canonicalized form (e.g. "pvt ltd" -> "private limited"). */
  normalized: string;
  /** Normalized form with trailing legal suffixes removed (retains meaningful name words). */
  core: string;
  /** Whitespace tokens from `normalized`. */
  tokens: string[];
  /** Whitespace tokens from `core` (meaningful company words). */
  coreTokens: string[];
}

export interface IndexedCompany {
  record: CompanyRecord;
  cinNormalized: string;
  nameNorm: NormalizedName;
  oldNameNorm: NormalizedName | null;
}

export interface SearchIndex {
  records: CompanyRecord[];
  indexed: IndexedCompany[];
  states: string[];
  statuses: string[];
  stateSet: Set<string>;
  statusSet: Set<string>;
  byCin: Map<string, IndexedCompany>;
  byExactName: Map<string, IndexedCompany[]>;
  byNormalizedName: Map<string, IndexedCompany[]>;
  byCoreName: Map<string, IndexedCompany[]>;
  byExactOldName: Map<string, IndexedCompany[]>;
  byNormalizedOldName: Map<string, IndexedCompany[]>;
  byCoreOldName: Map<string, IndexedCompany[]>;
  /** Dynamic inverse document frequency per token (higher = rarer / more distinctive). */
  tokenIdf: Map<string, number>;
  /** All unique tokens appearing in core names / former names (for suggestion generation). */
  vocabulary: string[];
  /** Popular core phrases for conservative spelling suggestions. */
  corePhraseCounts: Map<string, number>;
  /** Pre-built Fuse.js index for fuzzy candidate retrieval only. */
  fuse: import('fuse.js').default<FuseEntry>;
}

export interface FuseEntry {
  cin: string;
  nameNormalized: string;
  nameCore: string;
  oldNameNormalized: string;
  oldNameCore: string;
}
