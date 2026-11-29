// Types for scripts/search.mjs, so the TypeScript tests can import it.

export interface SearchEntry {
  kind: "location" | "hub";
  name: string;
  /** Path from the site root, e.g. "uluru/". */
  path: string;
  /** State or region and country, e.g. "Northern Territory, Australia". */
  place: string;
  manager: string;
  pill: { label: string; cls: string } | null;
  /** Other names the place is searched by. */
  terms: string[];
}

export interface PreparedEntry extends SearchEntry {
  nameWords: string[];
  termWords: string[];
  placeWords: string[];
}

export const MAX_QUERY: number;
export const MAX_RESULTS: number;
export function esc(value: string): string;
export function words(text: string): string[];
export function queryWords(q: string): string[];
export function prepare(index: SearchEntry[]): PreparedEntry[];
export function search(prepared: PreparedEntry[], q: string): PreparedEntry[];
export function renderResults(prepared: PreparedEntry[], q: string, root?: string): string;
export function renderSearchPage(template: string, prepared: PreparedEntry[], q: string | null): string;
