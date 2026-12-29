import { CompanyCard } from './components/company/CompanyCard.tsx';
import {
  InvalidQueryState,
  NoResultsState,
  WelcomeState,
} from './components/feedback/EmptyAndNoResults.tsx';
import { FilterToolbar } from './components/filters/FilterToolbar.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { Header } from './components/layout/Header.tsx';
import { SearchBar } from './components/search/SearchBar.tsx';
import { Pagination } from './components/ui/Pagination.tsx';
import { EXAMPLE_QUERIES, useCompanySearch } from './hooks/useCompanySearch.ts';

function App() {
  const {
    meta,
    states,
    statuses,
    stateFacetCounts,
    statusFacetCounts,
    maxQueryLength,
    inputValue,
    inputTruncatedLength,
    stateFilter,
    statusFilter,
    sortMode,
    hasActiveFilters,
    showInitialWelcome,
    response,
    paginatedResults,
    duplicateNameCounts,
    currentPage,
    totalPages,
    pageSize,
    setCurrentPage,
    handleInputChange,
    submitQuery,
    clearQuery,
    updateStateFilter,
    updateStatusFilter,
    clearFilters,
    updateSortMode,
    browseAll,
  } = useCompanySearch();

  const totalResults = response.results.length;
  const resetHome = () => {
    clearQuery();
    clearFilters();
    updateSortMode('relevance');
  };

  const statusAnnouncement = showInitialWelcome
    ? `Ready to search ${meta.totalRecords} sample companies.`
    : response.isInvalidQuery
      ? 'No searchable letters or numbers found in your query.'
      : totalResults === 0
        ? response.unfilteredTotal > 0
          ? `${response.unfilteredTotal} matching companies hidden by active filters.`
          : `No matching companies found for ${response.query}.`
        : `${totalResults} ${totalResults === 1 ? 'company' : 'companies'} found${response.query ? ` for ${response.query}` : ''}.`;

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <a
        href="#company-search-input"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0f2744] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to search input
      </a>

      <Header totalRecords={meta.totalRecords} onResetHome={resetHome} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
            Search Indian companies
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-balance text-slate-600">
            Look up companies by registered name, former name, or CIN — including typos and common
            abbreviations.
          </p>
        </div>

        <SearchBar
          value={inputValue}
          maxLength={maxQueryLength}
          truncatedOriginalLength={inputTruncatedLength}
          examples={EXAMPLE_QUERIES}
          onChange={handleInputChange}
          onSubmit={submitQuery}
          onClear={clearQuery}
        />

        <div className="mt-5">
          <FilterToolbar
            states={states}
            statuses={statuses}
            stateCounts={stateFacetCounts}
            statusCounts={statusFacetCounts}
            selectedState={stateFilter}
            selectedStatus={statusFilter}
            sortMode={sortMode}
            isEmptyQuery={response.isEmptyQuery}
            onStateChange={updateStateFilter}
            onStatusChange={updateStatusFilter}
            onSortChange={updateSortMode}
            onClearFilters={clearFilters}
          />
        </div>

        {/* Polite screen-reader live region for dynamic search count updates */}
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {statusAnnouncement}
        </p>

        <div className="mt-6">
          {showInitialWelcome ? (
            <WelcomeState
              totalRecords={meta.totalRecords}
              withOldName={meta.withOldName}
              onBrowseAll={browseAll}
            />
          ) : response.isInvalidQuery ? (
            <InvalidQueryState
              query={response.query}
              onClearQuery={clearQuery}
              onBrowseAll={browseAll}
            />
          ) : totalResults === 0 ? (
            <NoResultsState
              query={response.query}
              unfilteredTotal={response.unfilteredTotal}
              selectedState={stateFilter}
              selectedStatus={statusFilter}
              suggestions={response.suggestions}
              onClearFilters={clearFilters}
              onClearQuery={clearQuery}
              onSelectSuggestion={submitQuery}
              onBrowseAll={browseAll}
            />
          ) : (
            <section aria-labelledby="results-heading">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="results-heading"
                  className="scroll-mt-4 text-sm font-medium text-slate-700 tabular-nums"
                >
                  <strong className="font-semibold text-slate-900">{totalResults}</strong>{' '}
                  {totalResults === 1 ? 'company' : 'companies'}
                  {response.query ? (
                    <>
                      {' '}
                      matching{' '}
                      <span className="font-medium text-slate-900">
                        &ldquo;{response.query}&rdquo;
                      </span>
                    </>
                  ) : hasActiveFilters ? (
                    ' matching selected filters'
                  ) : (
                    ' in sample dataset'
                  )}
                </h2>
                {response.query && (
                  <button
                    type="button"
                    onClick={clearQuery}
                    className="-mr-2 inline-flex min-h-[44px] items-center rounded-md px-2 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-50 hover:underline sm:min-h-[36px]"
                  >
                    Clear search
                  </button>
                )}
              </div>

              <ul className="space-y-3" aria-label="Search results">
                {paginatedResults.map((result) => {
                  const sharedCount =
                    duplicateNameCounts.get(result.company.name.toLowerCase()) ?? 1;
                  return (
                    <li key={result.company.company_number}>
                      <CompanyCard result={result} sharedNameCount={sharedCount} />
                    </li>
                  );
                })}
              </ul>

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalResults={totalResults}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
              />
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default App;
