/** @vitest-environment happy-dom */

import { describe, expect, it } from 'vitest';

import {
  clearWsMapChildInteractiveAttribute,
  syncWsH3PaintAttributes,
  syncWsMapChildAttributes,
} from '../../../utils/sync-ws-map-child-attributes';

describe('syncWsMapChildAttributes', () => {
  it('sets string attributes on a map child CE', () => {
    const el = document.createElement('ws-h3');
    syncWsMapChildAttributes(el, {
      color: '#04a86d',
      opacity: 0.42,
      'stroke-color': '#04a86d',
      'stroke-width': 2.5,
    });
    expect(el.getAttribute('color')).toBe('#04a86d');
    expect(el.getAttribute('opacity')).toBe('0.42');
    expect(el.getAttribute('stroke-color')).toBe('#04a86d');
    expect(el.getAttribute('stroke-width')).toBe('2.5');
    clearWsMapChildInteractiveAttribute(el);
    expect(el.getAttribute('interactive')).toBeNull();
  });

  it('syncWsH3PaintAttributes maps camelCase paint to ws-h3 attrs', () => {
    const el = document.createElement('ws-h3');
    syncWsH3PaintAttributes(el, {
      color: '#04a86d',
      opacity: 0.42,
      strokeColor: '#04a86d',
      strokeWidth: 2.5,
    });
    expect(el.getAttribute('color')).toBe('#04a86d');
    expect(el.getAttribute('opacity')).toBe('0.42');
    expect(el.getAttribute('stroke-color')).toBe('#04a86d');
    expect(el.getAttribute('stroke-width')).toBe('2.5');
    expect(el.getAttribute('ring-opacity')).toBeNull();
  });

  it('syncWsH3PaintAttributes can set ring-opacity for center vs neighbor fills', () => {
    const el = document.createElement('ws-h3');
    syncWsH3PaintAttributes(el, {
      color: '#93c5fd',
      opacity: 0.12,
      ringOpacity: 0.18,
      strokeColor: '#93c5fd',
      strokeWidth: 0,
    });
    expect(el.getAttribute('opacity')).toBe('0.12');
    expect(el.getAttribute('ring-opacity')).toBe('0.18');
  });
});