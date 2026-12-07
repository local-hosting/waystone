import { describe, expect, it } from 'vitest';

import {
  wsH3ScopeOuterStrokeColor,
  liveScopeInnerWsH3PaintForTheme,
  liveScopeOuterWsH3PaintForTheme,
} from '../../../utils/ws-h3-scope-paint';

describe('live scope ws-h3 paint', () => {
  it('uses locker accent (not orange) for live pointer scope', () => {
    const accent = '#2271b3';
    const light = liveScopeOuterWsH3PaintForTheme('light', accent);
    expect(light.color).toBe(accent);
    expect(light.strokeColor).toBe(wsH3ScopeOuterStrokeColor(accent));
    expect(light.opacity).toBeGreaterThan(0.2);

    const dark = liveScopeOuterWsH3PaintForTheme('dark', accent);
    expect(dark.color).toBe(accent);
    expect(dark.strokeColor).toBe(wsH3ScopeOuterStrokeColor(accent));
  });

  it('uses a semi-transparent stroke on live outer hex only', () => {
    const accent = '#2271b3';
    const outer = liveScopeOuterWsH3PaintForTheme('light', accent);
    const inner = liveScopeInnerWsH3PaintForTheme('light', accent);
    expect(outer.strokeWidth).toBeGreaterThan(0);
    expect(outer.strokeColor).toBe(wsH3ScopeOuterStrokeColor(accent));
    expect(inner.strokeWidth).toBe(0);
    expect(inner.color).toBe(outer.color);
    expect(inner.opacity).toBeGreaterThan(outer.opacity ?? 0);
  });
});