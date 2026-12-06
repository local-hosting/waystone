import { describe, expect, it } from 'vitest';

import {
  coreWsH3PaintForTheme,
  wsH3ScopeInnerStrokeColor,
  wsH3ScopeOuterStrokeColor,
  outerRegionWsH3PaintForTheme,
} from '../../../utils/ws-h3-scope-paint';

describe('ws-h3-scope-paint', () => {
  it('uses orange for saved committed scope (not locker accent)', () => {
    const core = coreWsH3PaintForTheme('light', '#8e44ad');
    expect(core.color).toBe('#fb923c');
    expect(core.strokeColor).toBe(wsH3ScopeInnerStrokeColor('#ea580c'));
    expect(core.opacity).toBeGreaterThan(0);
    expect(core.strokeWidth).toBe(0);
    const outer = outerRegionWsH3PaintForTheme('light', '#8e44ad');
    expect(outer.color).toBe('#fb923c');
    expect(outer.strokeColor).toBe(wsH3ScopeOuterStrokeColor('#ea580c'));
    expect(outer.opacity).toBeLessThan(core.opacity);
    expect(outer.strokeWidth).toBeGreaterThan(0);
  });
});