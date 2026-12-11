import { describe, expect, it } from 'vitest';
import {
  applyPlaceSuggestion,
  suggestPlaceLabels,
} from '../../utils/suggest-place-labels';

const places = [
  { label: 'New York', queries: ['new york', 'nyc'] },
  { label: 'Seattle', queries: ['seattle'] },
  { label: 'San Francisco', queries: ['san francisco'] },
  { label: 'Brooklyn Bridge', queries: ['brooklyn bridge'] },
];

describe('suggestPlaceLabels', () => {
  it('suggests a place from the words after to', () => {
    expect(suggestPlaceLabels('move to sea', places).map((hit) => hit.label)).toEqual(['Seattle']);
  });

  it('matches an alias and a word inside a longer name', () => {
    expect(suggestPlaceLabels('ny', places).map((hit) => hit.label)).toEqual(['New York']);
    expect(suggestPlaceLabels('through the brook', places).map((hit) => hit.label)).toEqual([
      'Brooklyn Bridge',
    ]);
  });

  it('stays quiet until two characters of a place are typed', () => {
    expect(suggestPlaceLabels('move to', places)).toEqual([]);
    expect(suggestPlaceLabels('s', places)).toEqual([]);
  });

  it('replaces the typed fragment and keeps the command', () => {
    expect(applyPlaceSuggestion('Move to sea', 'Seattle', 'sea')).toBe('Move to Seattle');
  });
});
