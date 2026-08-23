import { describe, expect, it } from 'vitest';
import { padCompactH3CellIdForDisplay } from '../../../../host/h3-cell-id.js';

describe('padCompactH3CellIdForDisplay', () => {
  it('pads short compact ids with trailing zeros', () => {
    expect(padCompactH3CellIdForDisplay('820c0', 6)).toBe('820c00');
    expect(padCompactH3CellIdForDisplay('820c2', 6)).toBe('820c20');
    expect(padCompactH3CellIdForDisplay('820c07', 6)).toBe('820c07');
  });

  it('returns normalized ids when already at target length', () => {
    expect(padCompactH3CellIdForDisplay('830c25', 6)).toBe('830c25');
  });
});
