import { describe, expect, it } from 'vitest';

import {
  wsH3ScopeInnerStrokeColor,
  wsH3ScopeOuterStrokeColor,
  tentativeInnerWsH3PaintForTheme,
  tentativeOuterWsH3PaintForTheme,
} from '../../../utils/ws-h3-scope-paint';

describe('tentative ws-h3 scope paint', () => {
  it('uses neutral gray for save-preview hexes', () => {
    const inner = tentativeInnerWsH3PaintForTheme('light');
    expect(inner.strokeColor).toBe(wsH3ScopeInnerStrokeColor('#a3a3a3'));
    expect(inner.strokeWidth).toBe(0);
    expect(inner.opacity).toBe(0.38);
    const outer = tentativeOuterWsH3PaintForTheme('dark');
    expect(outer.strokeColor).toBe(wsH3ScopeOuterStrokeColor('#737373'));
    expect(outer.strokeWidth).toBeGreaterThan(0);
  });
});