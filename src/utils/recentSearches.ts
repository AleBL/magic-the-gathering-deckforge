import { STORAGE_KEYS, readStored, writeStored } from '../constants/storage';

const MAX_RECENT = 6;

export function readRecentSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(readStored(STORAGE_KEYS.recentSearches) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : [];
  } catch {
    return [];
  }
}

/** Most recent first, without duplicates (case-insensitive), capped. */
export function rememberSearch(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return readRecentSearches();
  const next = [
    trimmed,
    ...readRecentSearches().filter((entry) => entry.toLowerCase() !== trimmed.toLowerCase())
  ].slice(0, MAX_RECENT);
  writeStored(STORAGE_KEYS.recentSearches, JSON.stringify(next));
  return next;
}

export function clearRecentSearches() {
  writeStored(STORAGE_KEYS.recentSearches, null);
}
