import { Building2, FilterX, Hash, History, SearchX, Sparkles } from 'lucide-react';
import type { ExampleQuery } from '../../hooks/useCompanySearch.ts';
import type { SearchSuggestion } from '../../lib/search/index.ts';

interface WelcomeStateProps {
  totalRecords: number;
  withOldName: number;
  examples: readonly ExampleQuery[];
  onTryExample: (query: string) => void;
  onBrowseAll: () => void;
}

export function WelcomeState({
  totalRecords,
  withOldName,
  examples,
  onTryExample,
  onBrowseAll,
}: WelcomeStateProps) {
  return (
    <section
      aria-label="Search guide"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Start searching {totalRecords} company records
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Every result displays CIN, state, incorporation date, status, and paid-up capital to
            separate companies with identical names.
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseAll}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:border-teal-600 hover:bg-teal-50/60 hover:text-teal-900"
        >
          Browse all {totalRecords}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-100 bg-slate-50/80 p-3.5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
            <Building2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Registered name
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Handles typos, missing words, reordered terms, <span className="font-medium">Pvt Ltd</span>, and{' '}
            <span className="font-medium">(India)</span> variations.
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/80 p-3.5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
            <History className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Former name
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Searches {withOldName} recorded former names and labels matches clearly when a company
            was renamed.
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/80 p-3.5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
            <Hash className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Company number (CIN)
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Accepts full CINs (with or without hyphens/spaces), unambiguous segments, and flags
            near-misses.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <span>Quick examples:</span>
        {examples.slice(0, 3).map((ex) => (
          <button
            key={ex.query}
            type="button"
            onClick={() => onTryExample(ex.query)}
            className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-900"
          >
            {ex.label} <span className="font-normal text-slate-500">· {ex.hint}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

interface InvalidQueryStateProps {
  query: string;
  onClearQuery: () => void;
  onBrowseAll: () => void;
}

export function InvalidQueryState({ query, onClearQuery, onBrowseAll }: InvalidQueryStateProps) {
  return (
    <section
      role="status"
      className="rounded-xl border border-slate-200 bg-white p-6 text-center sm:p-8"
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700">
        <SearchX className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-3 text-base font-semibold text-slate-900">
        No searchable letters or numbers found
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm break-words text-slate-600">
        Your input <span className="font-medium text-slate-900">&ldquo;{query}&rdquo;</span> only
        contains punctuation or symbols. Try entering a company name, former name, or CIN.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onClearQuery}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0f2744] px-4 text-sm font-medium text-white transition-colors hover:bg-[#16375f]"
        >
          Clear search
        </button>
        <button
          type="button"
          onClick={onBrowseAll}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Browse all companies
        </button>
      </div>
    </section>
  );
}

interface NoResultsStateProps {
  query: string;
  unfilteredTotal: number;
  selectedState: string | null;
  selectedStatus: string | null;
  suggestions: readonly SearchSuggestion[];
  onClearFilters: () => void;
  onClearQuery: () => void;
  onSelectSuggestion: (query: string) => void;
  onBrowseAll: () => void;
}

export function NoResultsState({
  query,
  unfilteredTotal,
  selectedState,
  selectedStatus,
  suggestions,
  onClearFilters,
  onClearQuery,
  onSelectSuggestion,
  onBrowseAll,
}: NoResultsStateProps) {
  const isFilteredOut = unfilteredTotal > 0;
  const wordCount = query.trim().split(/\s+/).filter(Boolean).length;

  if (isFilteredOut) {
    const activeFilterText = [
      selectedState ? `state "${selectedState}"` : null,
      selectedStatus ? `status "${selectedStatus}"` : null,
    ]
      .filter(Boolean)
      .join(' and ');

    return (
      <section
        role="status"
        className="rounded-xl border border-slate-200 bg-white p-6 text-center sm:p-8"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-700">
          <FilterX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-semibold text-slate-900">
          Matching companies are hidden by filters
        </h2>
        <p className="mx-auto mt-1.5 max-w-lg text-sm break-words text-slate-600">
          Found <strong className="text-slate-900">{unfilteredTotal}</strong> matching{' '}
          {unfilteredTotal === 1 ? 'company' : 'companies'} for{' '}
          <span className="font-medium text-slate-900">&ldquo;{query}&rdquo;</span>, but none match{' '}
          {activeFilterText}.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0f2744] px-4 text-sm font-medium text-white transition-colors hover:bg-[#16375f]"
          >
            Clear filters to see {unfilteredTotal}
          </button>
          <button
            type="button"
            onClick={onClearQuery}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Clear search
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      role="status"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <SearchX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-semibold text-slate-900">
          No matching companies found
        </h2>
        <p className="mt-1.5 max-w-lg text-sm break-words text-slate-600">
          Nothing in the dataset matched{' '}
          <span className="font-medium text-slate-900">&ldquo;{query}&rdquo;</span>.
        </p>
      </div>

      {suggestions.length > 0 && (
        <div className="mx-auto mt-5 max-w-md rounded-lg border border-teal-200 bg-teal-50/50 p-3.5 text-left">
          <p className="flex items-center gap-1.5 text-xs font-medium text-teal-900">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Did you mean
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.query}
                type="button"
                onClick={() => onSelectSuggestion(suggestion.query)}
                className="inline-flex min-h-[34px] items-center rounded-md border border-teal-300 bg-white px-3 py-1 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100"
              >
                {suggestion.query}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto mt-5 max-w-md border-t border-slate-100 pt-4 text-left text-xs text-slate-600">
        <p className="font-medium text-slate-700">What to try next:</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          {wordCount >= 2 && (
            <li>Try searching with a shorter part of the name (for example, just the first word).</li>
          )}
          <li>Check for missing or swapped characters in the company number (CIN).</li>
          <li>Try a former company name if the entity was renamed.</li>
        </ul>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onClearQuery}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0f2744] px-4 text-sm font-medium text-white transition-colors hover:bg-[#16375f]"
        >
          Clear search
        </button>
        <button
          type="button"
          onClick={onBrowseAll}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Browse all companies
        </button>
      </div>
    </section>
  );
}
