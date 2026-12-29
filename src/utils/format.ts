/**
 * Pure formatting and safe text-highlight utilities.
 * Zero HTML string generation — all output renders strictly as React text nodes.
 */

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatInr(amount: number): string {
  return INR_FORMATTER.format(amount);
}

export function formatIsoDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? isoDate : DATE_FORMATTER.format(date);
}

export interface TextSegment {
  text: string;
  highlighted: boolean;
}

/**
 * Split original text into plain and highlighted segments based on reliably matched
 * tokens returned by the search engine. Avoids highlighting unmapped fuzzy noise.
 */
export function buildHighlightSegments(
  text: string,
  matchedTokens: readonly string[],
): TextSegment[] {
  if (!text || matchedTokens.length === 0) {
    return [{ text, highlighted: false }];
  }

  const normalizedTerms = [
    ...new Set(matchedTokens.map((t) => t.trim()).filter((t) => t.length >= 2)),
  ];
  if (normalizedTerms.length === 0) {
    return [{ text, highlighted: false }];
  }

  const lowerText = text.toLowerCase();
  const ranges: Array<[number, number]> = [];

  for (const term of normalizedTerms) {
    const lowerTerm = term.toLowerCase();
    let searchFrom = 0;
    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(lowerTerm, searchFrom);
      if (idx === -1) break;
      ranges.push([idx, idx + lowerTerm.length]);
      searchFrom = idx + lowerTerm.length;
    }
  }

  if (ranges.length === 0) {
    return [{ text, highlighted: false }];
  }

  // Merge overlapping or adjacent highlight intervals.
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: Array<[number, number]> = [];
  for (const [start, end] of ranges) {
    const prev = merged[merged.length - 1];
    if (!prev || start > prev[1]) {
      merged.push([start, end]);
    } else if (end > prev[1]) {
      prev[1] = end;
    }
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), highlighted: false });
    }
    segments.push({ text: text.slice(start, end), highlighted: true });
    cursor = end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false });
  }

  return segments;
}
