import { MAX_QUERY_LENGTH, type NormalizedName } from './types.ts';

/**
 * Pure normalization utilities for Indian company names, former names, and CIN identifiers.
 * Zero React, DOM, or Node dependencies.
 */

const LEGAL_SUFFIX_RULES: ReadonlyArray<{ pattern: RegExp; replacement: string }> = [
  { pattern: /\bpvt\s+ltd\b/g, replacement: 'private limited' },
  { pattern: /\bprivate\s+ltd\b/g, replacement: 'private limited' },
  { pattern: /\bpvt\s+limited\b/g, replacement: 'private limited' },
  { pattern: /\bp\s+ltd\b/g, replacement: 'private limited' },
  { pattern: /\bltd\b/g, replacement: 'limited' },
];

const TRAILING_LEGAL_SUFFIXES = [
  'private limited',
  'limited liability partnership',
  'public limited',
  'limited',
  'llp',
  'opc',
] as const;

const FULL_CIN_PATTERN = /^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;

/** Collapse whitespace and apply Unicode NFKC normalization. */
export function cleanWhitespace(input: string): string {
  return input.normalize('NFKC').replace(/\s+/g, ' ').trim();
}

/**
 * Enforce maximum query length safely on input, paste, and URL params.
 * Never throws; returns truncation metadata for visible user feedback.
 */
export function clampQuery(raw: string): {
  value: string;
  originalLength: number;
  wasTruncated: boolean;
} {
  const originalLength = raw.length;
  if (originalLength <= MAX_QUERY_LENGTH) {
    return { value: raw, originalLength, wasTruncated: false };
  }
  return {
    value: raw.slice(0, MAX_QUERY_LENGTH),
    originalLength,
    wasTruncated: true,
  };
}

/**
 * Normalize punctuation into spaces while preserving letters and digits.
 * Handles "(India)" vs "India", "Pvt. Ltd." vs "Pvt Ltd", hyphens, slashes, commas, quotes.
 */
export function stripPunctuation(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Canonicalize common Indian legal suffix abbreviations in an already punctuation-stripped string. */
export function canonicalizeLegalSuffixes(punctStripped: string): string {
  let result = punctStripped;
  for (const rule of LEGAL_SUFFIX_RULES) {
    result = result.replace(rule.pattern, rule.replacement);
  }
  return result.replace(/\s+/g, ' ').trim();
}

/**
 * Strip trailing legal entity suffixes (never removes meaningful brand/sector words).
 * If stripping would leave an empty string (e.g., query is literally "Private Limited"),
 * returns the original canonicalized string.
 */
export function stripTrailingLegalSuffix(normalized: string): string {
  let current = normalized.trim();
  for (const suffix of TRAILING_LEGAL_SUFFIXES) {
    if (current === suffix) {
      return normalized.trim();
    }
    if (current.endsWith(` ${suffix}`)) {
      const candidate = current.slice(0, -(suffix.length + 1)).trim();
      if (candidate.length > 0) {
        current = candidate;
      }
    }
  }
  return current;
}

/**
 * Produce all normalized representations of a company name or query while keeping
 * original display strings completely untouched.
 */
export function normalizeName(raw: string): NormalizedName {
  const exactLower = cleanWhitespace(raw).toLowerCase();
  const punctStripped = stripPunctuation(raw);
  const normalized = canonicalizeLegalSuffixes(punctStripped);
  const core = stripTrailingLegalSuffix(normalized);
  const tokens = normalized.length > 0 ? normalized.split(' ') : [];
  const coreTokens = core.length > 0 ? core.split(' ') : [];

  return {
    exactLower,
    normalized,
    core,
    tokens,
    coreTokens,
  };
}

/**
 * Normalize a company number / CIN candidate by stripping whitespace and harmless separators
 * (hyphens, spaces, underscores, slashes) and uppercasing.
 */
export function normalizeCin(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\s\-_/]+/g, '')
    .toUpperCase();
}

/** Returns true if a normalized string matches the full 21-char Indian CIN structure. */
export function isFullCinFormat(normalizedCin: string): boolean {
  return FULL_CIN_PATTERN.test(normalizedCin);
}

/**
 * Detect identifier-like queries (full CINs, partial CINs, or long digit-heavy codes).
 * Avoids treating short words or normal company names as CIN searches.
 */
export function isIdentifierLikeQuery(raw: string): boolean {
  const compact = normalizeCin(raw);
  if (compact.length < 5) return false;
  if (FULL_CIN_PATTERN.test(compact)) return true;

  const digitCount = (compact.match(/\d/g) ?? []).length;
  const letterCount = (compact.match(/[A-Z]/g) ?? []).length;

  // All-digit sequence of 5+ chars (e.g., last 6 digits of CIN)
  if (/^\d{5,}$/.test(compact)) return true;

  // Starts with typical CIN prefix U/L followed by digits (e.g., "U63241", "U63241UP")
  if (/^[UL]\d{3,}/.test(compact)) return true;

  // Contains PTC/PLC with digits (e.g. "PTC100000", "2023PTC100")
  if (/(?:PTC|PLC)\d{2,}/.test(compact) || /\d{4}(?:PTC|PLC)/.test(compact)) return true;

  // Mixed alphanumeric with significant digits (≥ 30% digits and length ≥ 6)
  if (
    compact.length >= 6 &&
    digitCount >= 3 &&
    letterCount >= 1 &&
    digitCount / compact.length >= 0.3
  ) {
    return true;
  }

  return false;
}

/** Check whether a query contains any searchable letter or digit. */
export function hasSearchableContent(raw: string): boolean {
  return /[\p{L}\p{N}]/u.test(raw);
}

/** Locale-independent deterministic string comparison (code unit order). */
export function compareStringsDeterministic(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
