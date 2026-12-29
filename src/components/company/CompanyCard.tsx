import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  GitMerge,
  History,
  Info,
} from 'lucide-react';
import { useState } from 'react';
import type { SearchResult } from '../../lib/search/index.ts';
import { formatInr, formatIsoDate } from '../../utils/format.ts';
import { HighlightText } from '../ui/HighlightText.tsx';

interface CompanyCardProps {
  result: SearchResult;
  sharedNameCount: number;
}

function StatusBadge({ status }: { status: string }) {
  const lower = status.toLowerCase();

  if (lower === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-emerald-800">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        {status}
      </span>
    );
  }
  if (lower === 'amalgamated') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-sky-800">
        <GitMerge className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
        {status}
      </span>
    );
  }
  if (lower === 'under liquidation') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-amber-900">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
        {status}
      </span>
    );
  }
  if (lower === 'strike off') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-rose-800">
        <Ban className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
        {status}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-slate-700">
      <Info className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
      {status}
    </span>
  );
}

export function CompanyCard({ result, sharedNameCount }: CompanyCardProps) {
  const { company, match } = result;
  const [copied, setCopied] = useState(false);

  const handleCopyCin = async () => {
    try {
      await navigator.clipboard.writeText(company.company_number);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for non-secure contexts or restricted clipboard permissions.
      const textArea = document.createElement('textarea');
      textArea.value = company.company_number;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } finally {
        document.body.removeChild(textArea);
      }
    }
  };

  const nameTokens = match.field === 'name' ? match.matchedTokens : [];
  const oldNameTokens = match.field === 'old_name' ? match.matchedTokens : [];
  const showMatchPill = match.field !== 'browse' && match.explanation.length > 0;
  const isFuzzyCin = match.type === 'fuzzy_cin';

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="text-base leading-snug font-semibold break-words text-slate-900 sm:text-[17px]">
            <HighlightText text={company.name} matchedTokens={nameTokens} />
          </h3>

          {(showMatchPill || sharedNameCount > 1) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {showMatchPill && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                    isFuzzyCin
                      ? 'border border-amber-300 bg-amber-50 text-amber-900'
                      : match.isFormerNameMatch
                        ? 'border border-indigo-200 bg-indigo-50 text-indigo-800'
                        : match.isApproximate
                          ? 'border border-slate-200 bg-slate-100 text-slate-700'
                          : 'border border-teal-200 bg-teal-50 text-teal-800'
                  }`}
                >
                  {match.isFormerNameMatch && <History className="h-3 w-3" aria-hidden="true" />}
                  {match.explanation}
                </span>
              )}
              {sharedNameCount > 1 && (
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                  Shared name · {sharedNameCount} entities
                </span>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 pt-0.5">
          <StatusBadge status={company.status} />
        </div>
      </div>

      {company.old_name !== null && (
        <div
          className={`mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${
            match.isFormerNameMatch
              ? 'border border-indigo-200 bg-indigo-50/70 text-indigo-950'
              : 'border border-slate-100 bg-slate-50 text-slate-600'
          }`}
        >
          <History
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              match.isFormerNameMatch ? 'text-indigo-600' : 'text-slate-400'
            }`}
            aria-hidden="true"
          />
          <p className="min-w-0 break-words">
            <span className="font-medium">Formerly known as:</span>{' '}
            <HighlightText text={company.old_name} matchedTokens={oldNameTokens} />
          </p>
        </div>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-3.5 text-sm lg:grid-cols-[1.65fr_1fr_0.9fr_0.95fr]">
        <div className="col-span-2 lg:col-span-1">
          <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
            Company Number (CIN)
          </dt>
          <dd className="mt-0.5 flex min-h-[28px] flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium break-all text-slate-900 tabular-nums sm:text-[13px] lg:break-normal">
              {company.company_number}
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={`Copy CIN ${company.company_number}`}
              className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors sm:h-7 ${
                copied
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </dd>
        </div>

        <div>
          <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">State</dt>
          <dd className="mt-0.5 flex min-h-[28px] items-center text-[13px] text-slate-900">
            {company.state}
          </dd>
        </div>

        <div>
          <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
            Incorporated
          </dt>
          <dd className="mt-0.5 flex min-h-[28px] items-center text-[13px] text-slate-900 tabular-nums">
            {formatIsoDate(company.incorporated)}
          </dd>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
            Paid-up Capital
          </dt>
          <dd className="mt-0.5 flex min-h-[28px] items-center text-[13px] font-medium text-slate-900 tabular-nums">
            {formatInr(company.paid_up_capital_inr)}
          </dd>
        </div>
      </dl>

      {isFuzzyCin && (
        <p className="mt-2.5 text-xs text-amber-800">
          Note: Approximate company number match — verify every digit carefully before relying on
          this record.
        </p>
      )}
    </article>
  );
}
