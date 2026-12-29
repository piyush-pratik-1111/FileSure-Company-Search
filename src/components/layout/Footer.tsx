export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Fictional sample dataset created for the FileSure internship selection assignment. Not
          official MCA registry records.
        </p>
        <p className="shrink-0 text-slate-400">
          Client-side search · No queries leave your browser
        </p>
      </div>
    </footer>
  );
}
