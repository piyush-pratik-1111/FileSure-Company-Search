import { SlidersHorizontal, X } from 'lucide-react';
import type { SortMode } from '../../lib/search/index.ts';

interface FilterToolbarProps {
  states: readonly string[];
  statuses: readonly string[];
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  selectedState: string | null;
  selectedStatus: string | null;
  sortMode: SortMode;
  isEmptyQuery: boolean;
  onStateChange: (value: string | null) => void;
  onStatusChange: (value: string | null) => void;
  onSortChange: (value: SortMode) => void;
  onClearFilters: () => void;
}

export function FilterToolbar({
  states,
  statuses,
  stateCounts,
  statusCounts,
  selectedState,
  selectedStatus,
  sortMode,
  isEmptyQuery,
  onStateChange,
  onStatusChange,
  onSortChange,
  onClearFilters,
}: FilterToolbarProps) {
  const hasFilters = selectedState !== null || selectedStatus !== null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="filter-state"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600"
            >
              <SlidersHorizontal className="h-3 w-3 text-slate-400" aria-hidden="true" />
              State
            </label>
            <select
              id="filter-state"
              value={selectedState ?? ''}
              onChange={(event) => onStateChange(event.target.value || null)}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 focus:outline-none sm:h-10"
            >
              <option value="">All states</option>
              {states.map((state) => (
                <option key={state} value={state}>
                  {state} ({stateCounts[state] ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="filter-status" className="text-xs font-medium text-slate-600">
              Status
            </label>
            <select
              id="filter-status"
              value={selectedStatus ?? ''}
              onChange={(event) => onStatusChange(event.target.value || null)}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 focus:outline-none sm:h-10"
            >
              <option value="">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status} ({statusCounts[status] ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="sort-mode" className="text-xs font-medium text-slate-600">
              Sort by
            </label>
            <select
              id="sort-mode"
              value={isEmptyQuery && sortMode === 'relevance' ? 'name_asc' : sortMode}
              onChange={(event) => onSortChange(event.target.value as SortMode)}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 focus:outline-none sm:h-10"
            >
              {!isEmptyQuery && <option value="relevance">Most relevant</option>}
              <option value="name_asc">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
            </select>
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>

      {hasFilters && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 text-xs">
          <span className="text-slate-500">Active filters:</span>
          {selectedState !== null && (
            <button
              type="button"
              onClick={() => onStateChange(null)}
              className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 font-medium text-teal-900 transition-colors hover:bg-teal-100"
              aria-label={`State: ${selectedState}, remove filter`}
            >
              <span>State: {selectedState}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          {selectedStatus !== null && (
            <button
              type="button"
              onClick={() => onStatusChange(null)}
              className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 font-medium text-teal-900 transition-colors hover:bg-teal-100"
              aria-label={`Status: ${selectedStatus}, remove filter`}
            >
              <span>Status: {selectedStatus}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
