export type PlaceLabel = {
  label: string;
  queries?: readonly string[];
};

export type PlaceLabelSuggestion = {
  label: string;
  fragment: string;
};

const MIN_FRAGMENT = 2;
const PLACE_CUES = new Set(['to', 'from', 'through', 'via', 'over', 'in', 'near', 'at', 'of']);
const FILLERS = new Set(['the', 'a', 'an']);

function normalize(text: string): string {
  return text.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Words after the last place cue, skipping a leading "the". */
export function placeQueryFragment(text: string): string {
  const tokens = normalize(text).split(' ').filter(Boolean);
  let start = 0;
  for (let index = 0; index < tokens.length; index += 1) {
    if (PLACE_CUES.has(tokens[index] ?? '')) start = index + 1;
  }
  while (start < tokens.length && FILLERS.has(tokens[start] ?? '')) start += 1;
  return tokens.slice(start).join(' ');
}

function matchesQuery(query: string, fragment: string): boolean {
  if (query.startsWith(fragment)) return true;
  if (fragment.includes(' ')) return false;
  return query.split(' ').some((word) => word.startsWith(fragment));
}

export function suggestPlaceLabels(
  text: string,
  places: readonly PlaceLabel[],
  limit = 6,
): PlaceLabelSuggestion[] {
  const fragment = placeQueryFragment(text);
  if (fragment.length < MIN_FRAGMENT) return [];
  const ranked: { suggestion: PlaceLabelSuggestion; rank: number }[] = [];
  const seen = new Set<string>();
  for (const place of places) {
    const label = place.label.trim();
    if (!label || seen.has(label)) continue;
    const queries = [normalize(label), ...(place.queries ?? []).map(normalize)].filter(Boolean);
    const prefix = queries.some((query) => query.startsWith(fragment));
    const word = queries.some((query) => matchesQuery(query, fragment));
    if (!prefix && !word) continue;
    seen.add(label);
    ranked.push({
      rank: prefix ? 0 : 1,
      suggestion: { label, fragment },
    });
  }
  ranked.sort((left, right) => left.rank - right.rank);
  return ranked.slice(0, limit).map((entry) => entry.suggestion);
}

export function applyPlaceSuggestion(text: string, label: string, fragment: string): string {
  const trimmed = text.replace(/\s+$/, '');
  const at = trimmed.toLowerCase().lastIndexOf(fragment.toLowerCase());
  if (at < 0) return `${trimmed} ${label}`.trim();
  return `${trimmed.slice(0, at)}${label}`;
}
