import { describe, expect, it } from 'vitest';
import { createWsMapStyle } from '../../../../adapters/svelte/createWsMapStyle';
import type { WsMapElement } from '../../../../adapters/shared/types';

describe('createWsMapStyle', () => {
  it('sync sets map-style attribute on ws-map element', () => {
    const el = document.createElement('ws-map') as WsMapElement;
    const style = createWsMapStyle(() => el, () => 'maptiler://dark');
    style.sync();
    expect(el.getAttribute('map-style')).toBe('maptiler://dark');
  });
});
