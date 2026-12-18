/** @vitest-environment happy-dom */

import { afterEach, describe, expect, it } from 'vitest';
import { applyDefaultMapHostBox } from '../../../components/elements/map/map-host-layout';

describe('applyDefaultMapHostBox', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.querySelectorAll('style').forEach((node) => node.remove());
  });

  it('fills the parent when the host has no author height', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    applyDefaultMapHostBox(host);

    expect(host.style.height).toBe('100%');
    expect(host.style.width).toBe('100%');
    expect(host.style.display).toBe('block');
  });

  it('keeps a stylesheet height instead of forcing 100%', () => {
    const style = document.createElement('style');
    style.textContent = '.base-map { display: block; width: 100%; height: 340px; }';
    document.head.appendChild(style);

    const host = document.createElement('div');
    host.className = 'base-map';
    document.body.appendChild(host);

    applyDefaultMapHostBox(host);

    expect(host.style.height).toBe('');
  });
});
