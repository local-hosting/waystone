import { describe, expect, it } from 'vitest';
import {
  assertLockerItemsFit,
  assertLockerSnapshotFits,
  chunkLockerItemEntries,
  LOCKER_SYNC_MAX_BYTES,
} from '../../../src/publish/locker-size-budget.js';

describe('locker-size-budget', () => {
  it('passes small snapshots', () => {
    expect(() =>
      assertLockerSnapshotFits([{ key: 'a', value: { ok: true } }]),
    ).not.toThrow();
    expect(LOCKER_SYNC_MAX_BYTES).toBe(512_000);
  });

  it('rejects oversized items', () => {
    const big = 'x'.repeat(LOCKER_SYNC_MAX_BYTES + 1);
    expect(() => assertLockerItemsFit([{ key: 'a', value: big }])).toThrow(
      /max/,
    );
  });

  it('chunks oversized map items into under-budget parts', () => {
    const zips = Array.from({ length: 40 }, (_, i) => String(10000 + i).padStart(5, '0'));
    const value: Record<string, string[]> = {};
    for (let i = 0; i < 12_000; i++) {
      value[`8${String(i).padStart(14, '0')}`] = zips;
    }
    const chunks = chunkLockerItemEntries({
      key: 'georef.crosswalk.h3-r5-to-zips',
      value,
    });
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(() => assertLockerItemsFit([chunk])).not.toThrow();
      expect(chunk.key).toBe('georef.crosswalk.h3-r5-to-zips');
    }
    const merged = Object.assign({}, ...chunks.map((chunk) => chunk.value));
    expect(Object.keys(merged)).toHaveLength(12_000);
  }, 60000);
});
