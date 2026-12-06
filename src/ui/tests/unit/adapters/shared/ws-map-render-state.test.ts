import { describe, expect, it } from 'vitest';
import {
  getWsMapInstance,
  isWsMapRenderable,
} from '../../../../adapters/shared/ws-map-render-state';
import type { WsMapElement } from '../../../../adapters/shared/types';

describe('ws-map-render-state', () => {
  it('getWsMapInstance returns map from element', () => {
    const el = document.createElement('ws-map') as WsMapElement;
    el.getMap = () => ({ id: 'map-1' });
    expect(getWsMapInstance(el)).toEqual({ id: 'map-1' });
  });

  it('isWsMapRenderable is true when style loaded or canvas present', () => {
    const el = document.createElement('ws-map') as WsMapElement;
    const canvas = document.createElement('canvas');
    el.appendChild(canvas);

    const withoutMap = isWsMapRenderable(el, null);
    expect(withoutMap.hasCanvas).toBe(true);
    expect(withoutMap.ready).toBe(false);

    const withStyle = isWsMapRenderable(el, { isStyleLoaded: () => true });
    expect(withStyle.styleLoaded).toBe(true);
    expect(withStyle.ready).toBe(true);
  });
});
