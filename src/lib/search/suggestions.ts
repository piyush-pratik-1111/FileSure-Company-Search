import { compareStringsDeterministic, isIdentifierLikeQuery, normalizeName } from './normalize.ts';
import { damerauLevenshtein } from './similarity.ts';
import type { SearchIndex, SearchSuggestion } from './types.ts';

const LEGAL_STOPWORDS = new Set(['private', 'limited', 'pvt', 'ltd', 'llp', 'opc']);

/**
 * Generate conservative, dataset-backed recovery suggestions when a search yields no results.
 * Avoids suggesting unrelated companies for gibberish queries or dead-end legal stopwords.
 */
export function generateSuggestions(
  rawQuery: string,
  index: SearchIndex,
  maxSuggestions = 3,
): SearchSuggestion[] {
  const queryNorm = normalizeName(rawQuery);
  const meaningfulTokens = queryNorm.coreTokens.filter((t) => !LEGAL_STOPWORDS.has(t));
  if (
    queryNorm.core.length < 3 ||
    meaningfulTokens.length === 0 ||
    isIdentifierLikeQuery(rawQuery)
  ) {
    return [];
  }

  const suggestions: SearchSuggestion[] = [];
  const seen = new Set<string>();
  const queryLower = queryNorm.core;

  // 1. Whole-phrase close spelling matches against actual core phrases in the dataset.
  const phraseCandidates: Array<{ phrase: string; dist: number; sim: number; count: number }> = [];
  for (const [phrase, count] of index.corePhraseCounts.entries()) {
    const maxDist = Math.min(3, Math.floor(Math.max(queryLower.length, phrase.length) * 0.3));
    if (maxDist < 1) continue;
    const dist = damerauLevenshtein(queryLower, phrase, maxDist);
    if (dist > 0 && dist <= maxDist) {
      const sim = 1 - dist / Math.max(queryLower.length, phrase.length);
      if (sim >= 0.72) {
        phraseCandidates.push({ phrase, dist, sim, count });
      }
    }
  }

  phraseCandidates.sort((a, b) => {
    if (a.dist !== b.dist) return a.dist - b.dist;
    if (Math.abs(a.sim - b.sim) > 1e-9) return b.sim - a.sim;
    if (a.count !== b.count) return b.count - a.count;
    return compareStringsDeterministic(a.phrase, b.phrase);
  });

  for (const candidate of phraseCandidates) {
    const display = toTitleCase(candidate.phrase);
    if (!seen.has(display.toLowerCase())) {
      seen.add(display.toLowerCase());
      suggestions.push({ query: display, reason: 'spelling' });
      if (suggestions.length >= maxSuggestions) return suggestions;
    }
  }

  // 2. If user typed 3+ words, suggest shorter prefix query if it actually matches records.
  if (queryNorm.coreTokens.length >= 2) {
    const firstWord = queryNorm.coreTokens[0];
    if (firstWord && firstWord.length >= 3) {
      // Find closest vocabulary match to the first word (or exact match)
      const exactFirst = index.vocabulary.includes(firstWord) ? firstWord : null;
      let bestWord = exactFirst;
      if (!bestWord) {
        let bestDist = 3;
        for (const vocabWord of index.vocabulary) {
          if (vocabWord.length < 4) continue;
          const dist = damerauLevenshtein(firstWord, vocabWord, 2);
          if (dist > 0 && dist < bestDist) {
            bestDist = dist;
            bestWord = vocabWord;
          }
        }
      }
      if (bestWord) {
        const display = toTitleCase(bestWord);
        if (!seen.has(display.toLowerCase()) && display.toLowerCase() !== queryLower) {
          seen.add(display.toLowerCase());
          suggestions.push({
            query: display,
            reason: exactFirst ? 'shorter_query' : 'spelling',
          });
        }
      }
    }
  }

  return suggestions.slice(0, maxSuggestions);
}

function toTitleCase(phrase: string): string {
  return phrase
    .split(' ')
    .map((word) => (word.length > 0 ? word[0]!.toUpperCase() + word.slice(1) : word))
    .join(' ');
}
