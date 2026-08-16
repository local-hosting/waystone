import { describe, expect, it } from 'vitest';
import { compactH3CellId, expandH3CellId } from '../../../host/lockers/h3-cell-id.js';

describe('lockers h3-cell-id', () => {
  it('compacts trailing f padding', () => {
    expect(compactH3CellId('84485b7ffffffff')).toBe('84485b7');
  });

  it('expands compact ids to 15 hex chars', () => {
    expect(expandH3CellId('84485b7')).toBe('84485b7ffffffff');
  });

  it('round-trips compact ↔ expand', () => {
    const full = '85283477fffffff';
    expect(expandH3CellId(compactH3CellId(full))).toBe(full);
  });
});
