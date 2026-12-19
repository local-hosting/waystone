/** @vitest-environment happy-dom */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bindMapScrollZoom,
  unbindMapScrollZoom,
} from '../../../components/elements/map/map-scroll-select';

function fakeMap() {
  const state = { enabled: true };
  return {
    state,
    scrollZoom: {
      enable: () => {
        state.enabled = true;
      },
      disable: () => {
        state.enabled = false;
      },
    },
  };
}

describe('map scroll zoom follows selection', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('registers the capture wheel listener as passive', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const spy = vi.spyOn(host, 'addEventListener');
    bindMapScrollZoom(host, fakeMap());

    const wheelCall = spy.mock.calls.find(([type]) => type === 'wheel');
    expect(wheelCall?.[2]).toEqual({ capture: true, passive: true });
  });

  it('keeps wheel zoom off until the map is focused', () => {
    const host = document.createElement('div');
    const canvas = document.createElement('div');
    host.appendChild(canvas);
    document.body.appendChild(host);
    const map = fakeMap();
    bindMapScrollZoom(host, map);

    expect(map.state.enabled).toBe(false);
    expect(host.classList.contains('ws-selected')).toBe(false);

    let wheelReachedCanvas = false;
    canvas.addEventListener('wheel', () => {
      wheelReachedCanvas = true;
    });
    canvas.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 40 }));
    expect(wheelReachedCanvas).toBe(false);

    host.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(host.classList.contains('ws-selected')).toBe(true);
    expect(map.state.enabled).toBe(true);

    canvas.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 40 }));
    expect(wheelReachedCanvas).toBe(true);
  });

  it('selects the map when the canvas is pressed, even if the canvas stops the event', () => {
    const host = document.createElement('div');
    const canvas = document.createElement('canvas');
    host.appendChild(canvas);
    document.body.appendChild(host);
    const map = fakeMap();
    bindMapScrollZoom(host, map);
    host.focus = () => {};
    canvas.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
    });

    canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));

    expect(host.classList.contains('ws-selected')).toBe(true);
    expect(map.state.enabled).toBe(true);
  });

  it('drops selection when focus leaves the map', () => {
    const host = document.createElement('div');
    const button = document.createElement('button');
    host.appendChild(button);
    document.body.appendChild(host);
    const map = fakeMap();
    bindMapScrollZoom(host, map);

    host.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    host.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: button }));
    expect(host.classList.contains('ws-selected')).toBe(true);
    expect(map.state.enabled).toBe(true);

    host.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    expect(host.classList.contains('ws-selected')).toBe(false);
    expect(map.state.enabled).toBe(false);
  });

  it('leaves scroll zoom on when scroll-zoom is always', () => {
    const host = document.createElement('div');
    host.setAttribute('scroll-zoom', 'always');
    document.body.appendChild(host);
    const map = fakeMap();
    bindMapScrollZoom(host, map);

    expect(map.state.enabled).toBe(true);
    expect(host.classList.contains('ws-selected')).toBe(false);
    expect(host.tabIndex).toBe(-1);
    unbindMapScrollZoom(host);
  });
});

describe('selected map chrome', () => {
  it('draws a light rounded grey border with a 1px transparent inset', () => {
    const css = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '../../../theme.css'),
      'utf8',
    );
    expect(css).toContain('ws-map.ws-selected');
    expect(css).toContain('border: 1px solid var(--ws-map-selected-border, #c8c8c8)');
    expect(css).toContain('border-radius: var(--ws-map-selected-radius, 8px)');
    expect(css).toContain('clip-path: inset(1px round 7px)');
    expect(css).toContain('background: transparent !important');
    expect(css).toContain('ws-map:not(.ws-selected) .maplibregl-ctrl-group');
  });
});
