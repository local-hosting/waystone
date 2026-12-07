import { describe, expect, it, vi } from 'vitest';
import { bindWsMapThemeRefresh } from '../../../utils/bind-ws-map-theme-refresh';

describe('bindWsMapThemeRefresh', () => {
  it('refreshes once for ws-map style lifecycle events', async () => {
    const listeners = new Map<string, EventListener>();
    const el = {
      addEventListener: vi.fn((type: string, listener: EventListener) => listeners.set(type, listener)),
      removeEventListener: vi.fn((type: string, _listener: EventListener) => listeners.delete(type)),
      whenStyleReady: vi.fn(async () => undefined),
    } as unknown as HTMLElement;
    const refresh = vi.fn(async () => undefined);

    const cleanup = bindWsMapThemeRefresh(el, refresh);
    listeners.get('ws-theme-change')?.(new Event('ws-theme-change'));
    await Promise.resolve();
    await Promise.resolve();

    expect(refresh).toHaveBeenCalledTimes(1);
    cleanup();
    expect(listeners.size).toBe(0);
  });
});
