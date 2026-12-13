import { afterEach, describe, expect, it, vi } from 'vitest';
import * as mapFreeze from '../../../components/elements/map/lifecycle/map-freeze';
import '../../../components/controls/clock-control';
import '../../../components/elements/map/map';

type InitMapElement = HTMLElement & {
  initializeMap: () => Promise<void>;
};

describe('ws-map initializeMap coalescing', () => {
  it('does not add a clock control', () => {
    const el = document.createElement('ws-map');
    el.setAttribute('data-pool-managed', '');
    document.body.appendChild(el);

    expect(customElements.get('ws-control-clock')).toBeTypeOf('function');
    expect(el.querySelector('ws-control-clock')).toBeNull();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('does not let a overlapping caller finish before the in-flight init resolves', async () => {
    let releaseWait!: () => void;
    const waitGate = new Promise<void>((resolve) => {
      releaseWait = resolve;
    });

    vi.spyOn(mapFreeze, 'waitUntilCanCreateMap').mockImplementation(async () => {
      await waitGate;
      return false;
    });
    vi.spyOn(mapFreeze, 'delayForWebGLRelease').mockResolvedValue(undefined);

    const el = document.createElement('ws-map') as InitMapElement;
    el.setAttribute('provider', 'maptiler');
    el.setAttribute('api-key', 'test-key');
    el.setAttribute('lat', '40');
    el.setAttribute('lng', '-74');
    el.style.width = '320px';
    el.style.height = '200px';
    document.body.appendChild(el);

    const finished: string[] = [];
    const first = el.initializeMap().then(() => finished.push('first'));
    const second = el.initializeMap().then(() => finished.push('second'));

    await Promise.resolve();
    expect(finished).toEqual([]);

    releaseWait();
    await Promise.all([first, second]);

    expect(finished).toEqual(['first', 'second']);
  });
});