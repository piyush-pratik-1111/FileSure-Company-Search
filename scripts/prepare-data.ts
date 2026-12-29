import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Papa from 'papaparse';
import type { CompanyRecord, DatasetMeta } from '../src/types/company.ts';

const REQUIRED_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

const CIN_REGEX = /^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const INTEGER_REGEX = /^\d+$/;

/** Warning-only reference map of Indian CIN state codes observed in registry data. */
const CIN_STATE_CODES: Record<string, string> = {
  Delhi: 'DL',
  Gujarat: 'GJ',
  Karnataka: 'KA',
  Kerala: 'KL',
  Maharashtra: 'MH',
  Rajasthan: 'RJ',
  'Tamil Nadu': 'TN',
  Telangana: 'TG',
  'Uttar Pradesh': 'UP',
  'West Bengal': 'WB',
};

export interface PrepareDataResult {
  records: CompanyRecord[];
  meta: DatasetMeta;
  warnings: string[];
}

function stripBom(input: string): string {
  return input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
}

function normalizeCell(value: string | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

function compareStringsDeterministic(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/** Lightweight suffix & punctuation canonicalization used only for dataset collision metrics. */
function canonicalizeForCollisionCheck(name: string): string {
  return name
    .toLowerCase()
    .replace(/[()]/g, ' ')
    .replace(/\bpvt\.?\s+ltd\.?\b/g, 'private limited')
    .replace(/\bprivate\s+ltd\.?\b/g, 'private limited')
    .replace(/\bltd\.?\b/g, 'limited')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidIsoCalendarDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function parseAndValidateCompaniesCsv(
  csvBuffer: Buffer,
  sourceFile = 'data/companies.csv',
): PrepareDataResult {
  const warnings: string[] = [];
  const sourceSha256 = createHash('sha256').update(csvBuffer).digest('hex');
  const rawText = stripBom(csvBuffer.toString('utf8'));

  const parsed = Papa.parse<Record<string, string>>(rawText, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    transformHeader: (header) => stripBom(header).trim(),
  });

  if (parsed.errors.length > 0) {
    const formatted = parsed.errors
      .slice(0, 5)
      .map((err) => `Row ${err.row ?? '?'}: ${err.message}`)
      .join('; ');
    throw new Error(`CSV parse failed with ${parsed.errors.length} error(s): ${formatted}`);
  }

  const fields = parsed.meta.fields ?? [];
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !fields.includes(col));
  if (missingColumns.length > 0) {
    throw new Error(`CSV missing required column(s): ${missingColumns.join(', ')}`);
  }

  const seenIds = new Set<string>();
  const records: CompanyRecord[] = [];
  const stateCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const nameCounts = new Map<string, number>();
  const normalizedNameCounts = new Map<string, number>();
  const oldNameCounts = new Map<string, number>();
  let minDate = '9999-99-99';
  let maxDate = '0000-00-00';
  let minCapital = Number.POSITIVE_INFINITY;
  let maxCapital = Number.NEGATIVE_INFINITY;
  let withOldName = 0;

  for (let i = 0; i < parsed.data.length; i += 1) {
    const row = parsed.data[i];
    if (!row) continue;
    const rowNum = i + 2;

    const companyNumber = normalizeCell(row.company_number);
    const name = normalizeCell(row.name);
    const rawOldName = normalizeCell(row.old_name);
    const oldName = rawOldName === '' ? null : rawOldName;
    const state = normalizeCell(row.state);
    const incorporated = normalizeCell(row.incorporated);
    const status = normalizeCell(row.status);
    const rawCapital = normalizeCell(row.paid_up_capital_inr);

    if (!companyNumber || !name || !state || !incorporated || !status || !rawCapital) {
      throw new Error(`Row ${rowNum}: missing required non-empty field.`);
    }

    if (seenIds.has(companyNumber)) {
      throw new Error(`Row ${rowNum}: duplicate company_number detected: ${companyNumber}`);
    }
    seenIds.add(companyNumber);

    const isValidCin = CIN_REGEX.test(companyNumber);
    if (!isValidCin) {
      warnings.push(`Row ${rowNum}: company_number ${companyNumber} does not match CIN format.`);
    }

    if (!isValidIsoCalendarDate(incorporated)) {
      throw new Error(`Row ${rowNum}: invalid incorporated date: ${incorporated}`);
    }

    if (isValidCin) {
      const cinStateCode = companyNumber.slice(6, 8);
      const expectedStateCode = CIN_STATE_CODES[state];
      if (expectedStateCode && cinStateCode !== expectedStateCode) {
        warnings.push(
          `Row ${rowNum}: CIN state code (${cinStateCode}) differs from ${state} (${expectedStateCode}).`,
        );
      }
      const cinYear = companyNumber.slice(8, 12);
      if (cinYear !== incorporated.slice(0, 4)) {
        warnings.push(
          `Row ${rowNum}: CIN year (${cinYear}) differs from incorporated year (${incorporated.slice(0, 4)}).`,
        );
      }
    }

    if (!INTEGER_REGEX.test(rawCapital)) {
      throw new Error(
        `Row ${rowNum}: paid_up_capital_inr must be a non-negative integer: ${rawCapital}`,
      );
    }
    const paidUpCapital = Number(rawCapital);
    if (!Number.isSafeInteger(paidUpCapital)) {
      throw new Error(
        `Row ${rowNum}: paid_up_capital_inr exceeds safe integer range: ${rawCapital}`,
      );
    }

    records.push({
      company_number: companyNumber,
      name,
      old_name: oldName,
      state,
      incorporated,
      status,
      paid_up_capital_inr: paidUpCapital,
    });

    stateCounts[state] = (stateCounts[state] ?? 0) + 1;
    statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
    const normalizedName = canonicalizeForCollisionCheck(name);
    normalizedNameCounts.set(normalizedName, (normalizedNameCounts.get(normalizedName) ?? 0) + 1);
    if (oldName !== null) {
      withOldName += 1;
      oldNameCounts.set(oldName, (oldNameCounts.get(oldName) ?? 0) + 1);
    }

    if (incorporated < minDate) minDate = incorporated;
    if (incorporated > maxDate) maxDate = incorporated;
    if (paidUpCapital < minCapital) minCapital = paidUpCapital;
    if (paidUpCapital > maxCapital) maxCapital = paidUpCapital;
  }

  // Locale-independent deterministic ordering by unique company_number
  records.sort((a, b) => compareStringsDeterministic(a.company_number, b.company_number));

  const currentNameLowerSet = new Set(records.map((r) => r.name.toLowerCase()));
  const currentNameCanonicalSet = new Set(
    records.map((r) => canonicalizeForCollisionCheck(r.name)),
  );

  const oldNameMatchesCurrentNameCount = records.filter(
    (r) => r.old_name !== null && currentNameLowerSet.has(r.old_name.toLowerCase()),
  ).length;
  const oldNameMatchesCurrentNameNormalizedCount = records.filter(
    (r) =>
      r.old_name !== null && currentNameCanonicalSet.has(canonicalizeForCollisionCheck(r.old_name)),
  ).length;

  const duplicateNameCount = [...nameCounts.values()].filter((count) => count > 1).length;
  const normalizedDuplicateNameCount = [...normalizedNameCounts.values()].filter(
    (count) => count > 1,
  ).length;
  const duplicateOldNameCount = [...oldNameCounts.values()].filter((count) => count > 1).length;

  const states = Object.keys(stateCounts).sort(compareStringsDeterministic);
  const statuses = Object.keys(statusCounts).sort(compareStringsDeterministic);

  const meta: DatasetMeta = {
    sourceFile,
    sourceSha256,
    totalRecords: records.length,
    withOldName,
    duplicateNameCount,
    normalizedDuplicateNameCount,
    duplicateOldNameCount,
    oldNameMatchesCurrentNameCount,
    oldNameMatchesCurrentNameNormalizedCount,
    states,
    statuses,
    stateCounts: Object.fromEntries(states.map((s) => [s, stateCounts[s] ?? 0])),
    statusCounts: Object.fromEntries(statuses.map((s) => [s, statusCounts[s] ?? 0])),
    incorporatedRange: {
      min: records.length > 0 ? minDate : '',
      max: records.length > 0 ? maxDate : '',
    },
    paidUpCapitalRange: {
      min: records.length > 0 ? minCapital : 0,
      max: records.length > 0 ? maxCapital : 0,
    },
  };

  return { records, meta, warnings };
}

function main(): void {
  const rootDir = resolve(process.cwd());
  const inputPath = resolve(rootDir, 'data/companies.csv');
  const recordsOutputPath = resolve(rootDir, 'src/data/companies.json');
  const metaOutputPath = resolve(rootDir, 'src/data/dataset-meta.json');

  const csvBuffer = readFileSync(inputPath);
  const { records, meta, warnings } = parseAndValidateCompaniesCsv(csvBuffer, 'data/companies.csv');

  mkdirSync(dirname(recordsOutputPath), { recursive: true });
  writeFileSync(recordsOutputPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
  writeFileSync(metaOutputPath, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');

  console.log(`Processed ${meta.totalRecords} records from data/companies.csv`);
  console.log(`  SHA-256: ${meta.sourceSha256}`);
  console.log(`  With old_name: ${meta.withOldName}`);
  console.log(
    `  Duplicate current names: ${meta.duplicateNameCount} exact / ${meta.normalizedDuplicateNameCount} normalized`,
  );
  console.log(`  Duplicate former names: ${meta.duplicateOldNameCount}`);
  console.log(
    `  old_name matching another current name: ${meta.oldNameMatchesCurrentNameCount} raw / ${meta.oldNameMatchesCurrentNameNormalizedCount} suffix-normalized`,
  );
  console.log(`  States (${meta.states.length}): ${meta.states.join(', ')}`);
  console.log(`  Statuses (${meta.statuses.length}): ${meta.statuses.join(', ')}`);
  if (warnings.length > 0) {
    console.warn(`  Warnings (${warnings.length}):`);
    for (const warning of warnings) {
      console.warn(`    - ${warning}`);
    }
  } else {
    console.log('  Validation warnings: 0');
  }
}

const currentFilePath = fileURLToPath(import.meta.url);
const invokedDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(currentFilePath);

if (invokedDirectly) {
  main();
}
