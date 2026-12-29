import type { CompanyRecord } from '../../types/company.ts';
import type { SearchFilters } from './types.ts';

/**
 * Validate requested state and status filters against the actual dataset values.
 * Invalid values from untrusted URL params degrade gracefully to null (no filter).
 */
export function validateFilters(
  filters: SearchFilters | undefined,
  validStates: Set<string>,
  validStatuses: Set<string>,
): { state: string | null; status: string | null } {
  const rawState = filters?.state?.trim() ?? '';
  const rawStatus = filters?.status?.trim() ?? '';

  const state = rawState.length > 0 && validStates.has(rawState) ? rawState : null;
  const status = rawStatus.length > 0 && validStatuses.has(rawStatus) ? rawStatus : null;

  return { state, status };
}

/** Check if a single company record matches the active validated filters. */
export function matchesFilters(
  record: CompanyRecord,
  appliedFilters: { state: string | null; status: string | null },
): boolean {
  if (appliedFilters.state !== null && record.state !== appliedFilters.state) {
    return false;
  }
  if (appliedFilters.status !== null && record.status !== appliedFilters.status) {
    return false;
  }
  return true;
}

/** Filter an array of records by validated state and status criteria. */
export function filterRecords(
  records: CompanyRecord[],
  appliedFilters: { state: string | null; status: string | null },
): CompanyRecord[] {
  if (appliedFilters.state === null && appliedFilters.status === null) {
    return records;
  }
  return records.filter((record) => matchesFilters(record, appliedFilters));
}
