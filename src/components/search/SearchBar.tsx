import { AlertCircle, Search, X } from 'lucide-react';
import { type FormEvent, useRef } from 'react';
import type { ExampleQuery } from '../../hooks/useCompanySearch.ts';

interface SearchBarProps {
  value: string;
  maxLength: number;
  truncatedOriginalLength: number | null;
  examples: readonly ExampleQuery[];
  onChange: (value: string) => void;
  onSubmit: (overrideQuery?: string) => void;
  onClear: () => void;
}

export function SearchBar({
  value,
  maxLength,
  truncatedOriginalLength,
  examples,
  onChange,
  onSubmit,
  onClear,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const handleClear = () => {
    onClear();
    inputRef.current?.focus();
  };

  const nearLimit = value.length >= Math.floor(maxLength * 0.85);

  return (
    <section aria-label="Company search" className="w-full">
      <form onSubmit={handleSubmit} role="search" className="w-full">
        <label htmlFor="company-search-input" className="sr-only">
          Search by company name, former name, or CIN
        </label>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 sm:left-3.5 sm:h-5 sm:w-5"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="company-search-input"
              name="q"
              type="text"
              inputMode="search"
              autoComplete="off"
              spellCheck={false}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder="Name, old name, or CIN..."
              aria-describedby={
                truncatedOriginalLength !== null ? 'search-truncation-notice' : 'search-input-hint'
              }
              className={`h-12 w-full rounded-lg border border-slate-300 bg-white pl-9 text-sm text-slate-900 shadow-xs transition-colors placeholder:text-slate-500 hover:border-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 focus:outline-none sm:pl-11 sm:text-[15px] ${
                value.length > 0 ? 'pr-10 sm:pr-11' : 'pr-3'
              }`}
            />
            {value.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search query"
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0f2744] px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#16375f] active:bg-[#0b1d33]"
          >
            <Search className="h-4 w-4 sm:hidden" aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p id="search-input-hint" className="text-slate-500">
            Supports abbreviations (Pvt Ltd, Ltd), spelling mistakes, former names, and CINs.
          </p>
          {nearLimit && (
            <span
              className={`tabular-nums ${value.length >= maxLength ? 'font-medium text-amber-700' : 'text-slate-500'}`}
            >
              {value.length} / {maxLength}
            </span>
          )}
        </div>

        {truncatedOriginalLength !== null && (
          <div
            id="search-truncation-notice"
            role="status"
            className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <p>
              Query shortened from <strong>{truncatedOriginalLength}</strong> to{' '}
              <strong>{maxLength}</strong> characters (maximum supported length).
            </p>
          </div>
        )}
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="mr-1 text-slate-500">Try:</span>
        {examples.map((example) => (
          <button
            key={example.query}
            type="button"
            onClick={() => onSubmit(example.query)}
            className="inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-700 transition-colors hover:border-teal-600 hover:bg-teal-50/60 hover:text-teal-900"
          >
            <span className="truncate font-medium">{example.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
