/**
 * Domain types matching the exact schema of data/companies.csv.
 * No fields are fabricated beyond the source CSV columns.
 * State and status filter options are derived dynamically from the dataset.
 */

export interface CompanyRecord {
  /** Unique 21-character Indian CIN preserved verbatim as a string. */
  company_number: string;
  /** Full registered company name preserved verbatim for display. */
  name: string;
  /** Former registered company name if present in the dataset, otherwise null. */
  old_name: string | null;
  /** State or union territory of registration. */
  state: string;
  /** Incorporation date in ISO YYYY-MM-DD format. */
  incorporated: string;
  /** Registry status text. */
  status: string;
  /** Paid-up capital in Indian Rupees (integer). */
  paid_up_capital_inr: number;
}

export interface DatasetMeta {
  sourceFile: string;
  sourceSha256: string;
  totalRecords: number;
  withOldName: number;
  duplicateNameCount: number;
  normalizedDuplicateNameCount: number;
  duplicateOldNameCount: number;
  oldNameMatchesCurrentNameCount: number;
  oldNameMatchesCurrentNameNormalizedCount: number;
  states: string[];
  statuses: string[];
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  incorporatedRange: {
    min: string;
    max: string;
  };
  paidUpCapitalRange: {
    min: number;
    max: number;
  };
}
