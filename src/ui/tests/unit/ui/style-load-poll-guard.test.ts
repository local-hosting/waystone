import { describe, expect, it } from 'vitest';
import { shouldSilenceStyleLoadPoll } from '../../../components/elements/map/style/style-load-poll-guard';
import { waitForMapStyleReady } from '../../../components/elements/map/lifecycle/map-freeze';

describe('shouldSilenceStyleLoadPoll', () => {
  it('aborts when the map instance is gone', () => {
    expect(shouldSilenceStyleLoadPoll({ hasMap: false, isFrozen: false })).toBe(true);
  });

  it('aborts when the element is frozen', () => {
    expect(shouldSilenceStyleLoadPoll({ hasMap: true, isFrozen: true })).toBe(true);
  });

  it('continues waiting while the map is live and unfrozen', () => {
    expect(shouldSilenceStyleLoadPoll({ hasMap: true, isFrozen: false })).toBe(false);
  });
});

describe('waitForMapStyleReady', () => {
  it('uses style.load events instead of polling or isStyleLoaded', async () => {
    const handlers = new Map<string, () => void>();
    let styleLoadedChecks = 0;
    const map = {
      isStyleLoaded: () => {
        styleLoadedChecks += 1;
        return false;
      },
      on: (event: string, handler: () => void) => handlers.set(event, handler),
      off: (event: string, handler: () => void) => {
        if (handlers.get(event) === handler) handlers.delete(event);
      },
      getStyle: () => null,
    };

    const ready = waitForMapStyleReady(map, 100);
    handlers.get('style.load')?.();
    await expect(ready).resolves.toBe(true);
    expect(styleLoadedChecks).toBe(0);
  });

  it('returns immediately from an already-present style object', async () => {
    await expect(waitForMapStyleReady({
      getStyle: () => ({ version: 8 }),
    }, 100)).resolves.toBe(true);
  });

  it('returns false after a bounded timeout', async () => {
    await expect(waitForMapStyleReady({
      isStyleLoaded: () => false,
      on: () => {},
      off: () => {},
    }, 5)).resolves.toBe(false);
  });

  it('accepts a style object that appears before the timeout even if load events were missed', async () => {
    let style: { version: number } | null = null;
    const ready = waitForMapStyleReady({
      getStyle: () => style,
      on: () => {},
      off: () => {},
    }, 20);
    style = { version: 8 };
    await expect(ready).resolves.toBe(true);
  });
});