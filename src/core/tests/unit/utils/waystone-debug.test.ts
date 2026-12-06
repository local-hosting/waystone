import { describe, it, expect, vi, beforeEach } from 'vitest';

const pbSpy = vi.hoisted(() => ({
  debug: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  child: vi.fn(),
}));

vi.mock('@local-hosting/logger/browser', () => ({
  createBrowserLogger: vi.fn(() => ({
    child: pbSpy.child.mockImplementation(() => ({
      debug: pbSpy.debug,
      warn: pbSpy.warn,
      error: pbSpy.error,
      child: pbSpy.child,
    })),
    debug: pbSpy.debug,
    warn: pbSpy.warn,
    error: pbSpy.error,
  })),
}));

import { waystoneDebug } from '../../../utils/waystone-debug';

const FLAG = '__WAYSTONE_DEBUG_TEST__';

describe('waystoneDebug', () => {
  beforeEach(() => {
    pbSpy.debug.mockClear();
    (globalThis as Record<string, boolean | undefined>)[FLAG] = true;
  });

  it('returns the same debug surface for repeated scope lookups', () => {
    const a = waystoneDebug('map', FLAG);
    const b = waystoneDebug('map', FLAG);
    expect(a).toBe(b);
  });

  it('strips ws- prefix from scope when binding module', () => {
    const debug = waystoneDebug('ws-h3', FLAG);
    debug.log('cells', 2);
    expect(pbSpy.debug).toHaveBeenCalledWith('cells', { detail: 2 });
  });
});