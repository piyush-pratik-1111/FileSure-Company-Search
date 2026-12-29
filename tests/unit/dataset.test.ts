import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseAndValidateCompaniesCsv } from '../../scripts/prepare-data.ts';
import companies from '../../src/data/companies.json';
import datasetMeta from '../../src/data/dataset-meta.json';

describe('dataset preprocessing & integrity', () => {
  it('parses official data/companies.csv preserving all 600 records with zero warnings', () => {
    const csvBuffer = readFileSync(resolve(process.cwd(), 'data/companies.csv'));
    const result = parseAndValidateCompaniesCsv(csvBuffer);

    expect(result.meta.totalRecords).toBe(600);
    expect(result.records).toHaveLength(600);
    expect(result.warnings).toHaveLength(0);
    expect(result.meta.withOldName).toBe(90);
    expect(result.meta.duplicateNameCount).toBe(132);
    expect(result.meta.normalizedDuplicateNameCount).toBe(138);
    expect(result.meta.oldNameMatchesCurrentNameCount).toBe(30);
    expect(result.meta.oldNameMatchesCurrentNameNormalizedCount).toBe(53);
    expect(result.meta.states).toHaveLength(10);
    expect(result.meta.statuses).toHaveLength(4);
    expect(result.meta.sourceSha256).toBe(
      'fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09',
    );
  });

  it('keeps generated JSON in sync with metadata and unique company_number identities', () => {
    expect(companies).toHaveLength(datasetMeta.totalRecords);
    const ids = new Set(companies.map((c) => c.company_number));
    expect(ids.size).toBe(600);

    const withOldName = companies.filter((c) => c.old_name !== null);
    expect(withOldName).toHaveLength(datasetMeta.withOldName);

    // Confirm duplicate exact names are preserved as distinct records
    const manthan = companies.filter((c) => c.name === 'Manthan Logistics Private Limited');
    expect(manthan.length).toBeGreaterThan(1);
    expect(new Set(manthan.map((c) => c.company_number)).size).toBe(manthan.length);
  });

  it('handles UTF-8 BOM, quoted values with commas, and whitespace normalization', () => {
    const sample =
      '\uFEFFcompany_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n' +
      'U12345MH2020PTC000001,"Acme,  India  Private Limited","Old, Name Pvt Ltd",Maharashtra,2020-01-15,Active,1000000\n';
    const result = parseAndValidateCompaniesCsv(Buffer.from(sample, 'utf8'));

    expect(result.records).toHaveLength(1);
    expect(result.records[0]?.company_number).toBe('U12345MH2020PTC000001');
    expect(result.records[0]?.name).toBe('Acme, India Private Limited');
    expect(result.records[0]?.old_name).toBe('Old, Name Pvt Ltd');
  });

  it('rejects duplicate company_number values explicitly', () => {
    const sample =
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n' +
      'U12345MH2020PTC000001,Alpha Private Limited,,Maharashtra,2020-01-15,Active,1000000\n' +
      'U12345MH2020PTC000001,Beta Private Limited,,Gujarat,2021-02-20,Active,2000000\n';
    expect(() => parseAndValidateCompaniesCsv(Buffer.from(sample, 'utf8'))).toThrow(
      /duplicate company_number/i,
    );
  });

  it('rejects missing required schema columns', () => {
    const sample = 'company_number,name\nU12345MH2020PTC000001,Alpha Private Limited\n';
    expect(() => parseAndValidateCompaniesCsv(Buffer.from(sample, 'utf8'))).toThrow(
      /missing required column/i,
    );
  });

  it('rejects impossible calendar dates that Date.parse would silently roll over', () => {
    const sample =
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n' +
      'U12345MH2023PTC000001,Alpha Private Limited,,Maharashtra,2023-02-31,Active,1000000\n';
    expect(() => parseAndValidateCompaniesCsv(Buffer.from(sample, 'utf8'))).toThrow(
      /invalid incorporated date/i,
    );
  });

  it('rejects non-integer paid_up_capital_inr values', () => {
    const sample =
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n' +
      'U12345MH2023PTC000001,Alpha Private Limited,,Maharashtra,2023-02-15,Active,1000.5\n';
    expect(() => parseAndValidateCompaniesCsv(Buffer.from(sample, 'utf8'))).toThrow(
      /non-negative integer/i,
    );
  });

  it('warns when CIN state code disagrees with state column without dropping record', () => {
    const sample =
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n' +
      'U12345DL2023PTC000001,Alpha Private Limited,,Maharashtra,2023-02-15,Active,1000000\n';
    const result = parseAndValidateCompaniesCsv(Buffer.from(sample, 'utf8'));

    expect(result.records).toHaveLength(1);
    expect(result.warnings.some((w) => /CIN state code/i.test(w))).toBe(true);
  });

  it('produces identical output ordering regardless of CSV row order', () => {
    const rowA =
      'U12345MH2020PTC000002,Beta Private Limited,,Maharashtra,2020-01-15,Active,1000000';
    const rowB =
      'U12345MH2020PTC000001,Alpha Private Limited,,Maharashtra,2020-01-15,Active,1000000';
    const header = 'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n';
    const res1 = parseAndValidateCompaniesCsv(Buffer.from(`${header}${rowA}\n${rowB}\n`, 'utf8'));
    const res2 = parseAndValidateCompaniesCsv(Buffer.from(`${header}${rowB}\n${rowA}\n`, 'utf8'));

    expect(res1.records).toEqual(res2.records);
    expect(res1.records[0]?.company_number).toBe('U12345MH2020PTC000001');
  });
});
