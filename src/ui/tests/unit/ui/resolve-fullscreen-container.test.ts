import { afterEach, describe, expect, it } from 'vitest';

import { resolveFullscreenContainer } from '../../../components/controls/resolve-fullscreen-container';

describe('resolveFullscreenContainer', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('returns undefined when container is missing', () => {
    expect(resolveFullscreenContainer(null)).toBeUndefined();
    expect(resolveFullscreenContainer(undefined)).toBeUndefined();
    expect(resolveFullscreenContainer('')).toBeUndefined();
    expect(resolveFullscreenContainer('   ')).toBeUndefined();
  });

  it('returns an HTMLElement argument as-is', () => {
    const el = document.createElement('div');
    expect(resolveFullscreenContainer(el)).toBe(el);
  });

  it('resolves a selector via closest from the control host', () => {
    const shell = document.createElement('div');
    shell.className = 'map-shell';
    const map = document.createElement('ws-map');
    const control = document.createElement('ws-control-fullscreen');
    map.appendChild(control);
    shell.appendChild(map);
    document.body.appendChild(shell);

    expect(resolveFullscreenContainer('.map-shell', control)).toBe(shell);
  });

  it('falls back to document.querySelector when closest misses', () => {
    const shell = document.createElement('div');
    shell.className = 'map-shell';
    document.body.appendChild(shell);
    const orphan = document.createElement('ws-control-fullscreen');
    document.body.appendChild(orphan);

    expect(resolveFullscreenContainer('.map-shell', orphan)).toBe(shell);
  });
});
