import { afterEach, describe, expect, it, vi } from 'vitest';

const tile = vi.fn(async () => ({ data: {} }));

vi.mock('pmtiles', () => ({
  Protocol: class Protocol {
    tile = tile;
  },
}));

import {
  ensurePmtilesProtocol,
  repairPmtilesUrl,
  resetPmtilesProtocolForTests,
} from '../../../providers/pmtiles-protocol';

const archive = 'pmtiles://https://tiles.example.com/2026-11-18.0/buildings.pmtiles';

describe('pmtiles protocol', () => {
  afterEach(() => {
    resetPmtilesProtocolForTests();
    tile.mockClear();
  });

  it('restores the scheme colon that URL round-tripping drops', () => {
    const roundTripped = new URL(archive).href;
    expect(roundTripped).toBe('pmtiles://https//tiles.example.com/2026-11-18.0/buildings.pmtiles');
    expect(repairPmtilesUrl(roundTripped)).toBe(archive);
    expect(repairPmtilesUrl(`${new URL(archive).href}/14/4824/6158`)).toBe(`${archive}/14/4824/6158`);
    expect(repairPmtilesUrl(archive)).toBe(archive);
  });

  it('hands repaired urls to pmtiles and registers once per sdk', async () => {
    const addProtocol = vi.fn();
    const sdk = { addProtocol };
    await ensurePmtilesProtocol(sdk);
    await ensurePmtilesProtocol(sdk);
    expect(addProtocol).toHaveBeenCalledTimes(1);

    const handler = addProtocol.mock.calls[0]![1] as (
      params: unknown,
      abortController: AbortController
    ) => Promise<unknown>;
    const abortController = new AbortController();
    await handler({ url: new URL(archive).href, type: 'json' }, abortController);
    expect(tile).toHaveBeenCalledWith({ url: archive, type: 'json' }, abortController);

    await ensurePmtilesProtocol({ addProtocol: vi.fn() });
    expect(addProtocol).toHaveBeenCalledTimes(1);
  });
});
