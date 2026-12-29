import Fuse from 'fuse.js';
import type { CompanyRecord } from '../../types/company.ts';
import { compareStringsDeterministic, normalizeCin, normalizeName } from './normalize.ts';
import type { FuseEntry, IndexedCompany, SearchIndex } from './types.ts';

function pushToMap(map: Map<string, IndexedCompany[]>, key: string, item: IndexedCompany): void {
  if (!key) return;
  const list = map.get(key);
  if (list) {
    list.push(item);
  } else {
    map.set(key, [item]);
  }
}

/**
 * Build the immutable search index once per dataset lifecycle.
 * Precomputes normalized forms, exact lookup maps, dynamic token IDF weights,
 * suggestion vocabulary, and a Fuse.js index for fuzzy candidate retrieval.
 */
export function createSearchIndex(records: CompanyRecord[]): SearchIndex {
  const byCin = new Map<string, IndexedCompany>();
  const byExactName = new Map<string, IndexedCompany[]>();
  const byNormalizedName = new Map<string, IndexedCompany[]>();
  const byCoreName = new Map<string, IndexedCompany[]>();
  const byExactOldName = new Map<string, IndexedCompany[]>();
  const byNormalizedOldName = new Map<string, IndexedCompany[]>();
  const byCoreOldName = new Map<string, IndexedCompany[]>();

  const stateSet = new Set<string>();
  const statusSet = new Set<string>();
  const tokenDocFreq = new Map<string, number>();
  const corePhraseCounts = new Map<string, number>();
  const indexed: IndexedCompany[] = [];
  const fuseEntries: FuseEntry[] = [];

  for (const record of records) {
    const cinNormalized = normalizeCin(record.company_number);
    if (byCin.has(cinNormalized)) {
      // Defensive guard: never silently overwrite or drop records with colliding CINs.
      continue;
    }

    const nameNorm = normalizeName(record.name);
    const oldNameNorm = record.old_name !== null ? normalizeName(record.old_name) : null;

    const entry: IndexedCompany = {
      record,
      cinNormalized,
      nameNorm,
      oldNameNorm,
    };

    indexed.push(entry);
    byCin.set(cinNormalized, entry);
    stateSet.add(record.state);
    statusSet.add(record.status);

    pushToMap(byExactName, nameNorm.exactLower, entry);
    pushToMap(byNormalizedName, nameNorm.normalized, entry);
    pushToMap(byCoreName, nameNorm.core, entry);

    if (oldNameNorm !== null) {
      pushToMap(byExactOldName, oldNameNorm.exactLower, entry);
      pushToMap(byNormalizedOldName, oldNameNorm.normalized, entry);
      pushToMap(byCoreOldName, oldNameNorm.core, entry);
    }

    // Track document frequency once per record across current + former tokens.
    const docTokens = new Set<string>(nameNorm.tokens);
    if (oldNameNorm !== null) {
      for (const token of oldNameNorm.tokens) {
        docTokens.add(token);
      }
    }
    for (const token of docTokens) {
      tokenDocFreq.set(token, (tokenDocFreq.get(token) ?? 0) + 1);
    }

    if (nameNorm.core) {
      corePhraseCounts.set(nameNorm.core, (corePhraseCounts.get(nameNorm.core) ?? 0) + 1);
    }
    if (oldNameNorm?.core) {
      corePhraseCounts.set(oldNameNorm.core, (corePhraseCounts.get(oldNameNorm.core) ?? 0) + 1);
    }

    fuseEntries.push({
      cin: cinNormalized,
      nameNormalized: nameNorm.normalized,
      nameCore: nameNorm.core,
      oldNameNormalized: oldNameNorm?.normalized ?? '',
      oldNameCore: oldNameNorm?.core ?? '',
    });
  }

  // Smooth IDF: log((N + 1) / (df + 1)) + 1 so common suffix/sector words rank lower than rare brand stems.
  const totalDocs = indexed.length;
  const tokenIdf = new Map<string, number>();
  for (const [token, df] of tokenDocFreq.entries()) {
    tokenIdf.set(token, Math.log((totalDocs + 1) / (df + 1)) + 1);
  }

  const vocabulary = [...tokenDocFreq.keys()].sort(compareStringsDeterministic);
  const states = [...stateSet].sort(compareStringsDeterministic);
  const statuses = [...statusSet].sort(compareStringsDeterministic);

  const fuse = new Fuse(fuseEntries, {
    includeScore: true,
    ignoreLocation: true,
    threshold: 0.36,
    minMatchCharLength: 3,
    keys: [
      { name: 'nameCore', weight: 0.45 },
      { name: 'nameNormalized', weight: 0.25 },
      { name: 'oldNameCore', weight: 0.2 },
      { name: 'oldNameNormalized', weight: 0.1 },
    ],
  });

  return {
    records,
    indexed,
    states,
    statuses,
    stateSet,
    statusSet,
    byCin,
    byExactName,
    byNormalizedName,
    byCoreName,
    byExactOldName,
    byNormalizedOldName,
    byCoreOldName,
    tokenIdf,
    vocabulary,
    corePhraseCounts,
    fuse,
  };
}
