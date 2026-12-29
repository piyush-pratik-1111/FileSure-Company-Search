import { Building2 } from 'lucide-react';

interface HeaderProps {
  totalRecords: number;
  onResetHome: () => void;
}

export function Header({ totalRecords, onResetHome }: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onResetHome}
          className="group flex min-w-0 items-center gap-2.5 rounded-lg text-left focus-visible:outline-offset-4"
          aria-label="FileSure Company Search home"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0f2744] text-white transition-colors group-hover:bg-[#16375f]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
            FileSure{' '}
            <span className="hidden font-normal text-slate-500 min-[360px]:inline">
              Company Search
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-slate-600 tabular-nums">
            <span className="sm:hidden">{totalRecords} records</span>
            <span className="hidden sm:inline">{totalRecords} sample records</span>
          </span>
        </div>
      </div>
    </header>
  );
}
