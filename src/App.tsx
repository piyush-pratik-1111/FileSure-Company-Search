import datasetMeta from './data/dataset-meta.json';

/**
 * Phase 1 foundation shell verifying the build pipeline and preprocessed dataset.
 * The search engine is implemented in Phase 2 and the full UI in Phase 3.
 */
function App() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
        <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
          FileSure Company Search — Foundation
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">
          Dataset &amp; Project Foundation Ready
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Phase 1 scaffolding is complete. Search engine implementation begins in Phase 2 after
          Checkpoint 1 architecture review.
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-6 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-slate-500">Companies</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">
              {datasetMeta.totalRecords}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Former names</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">{datasetMeta.withOldName}</dd>
          </div>
          <div>
            <dt className="text-slate-500">States</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">
              {datasetMeta.states.length}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Statuses</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">
              {datasetMeta.statuses.length}
            </dd>
          </div>
        </dl>
      </div>
    </main>
  );
}

export default App;
