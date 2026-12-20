import { describe, expect, it } from 'vitest';
import { makiDataUrl, makiImageId, makiSvg } from '../../../icons/maki.ts';

describe('maki stop icons', () => {
  it('paints the glyph in the route stroke color', () => {
    const svg = makiSvg('cafe', 15, '#2563eb');
    expect(svg).toContain('fill="#2563eb"');
    expect(svg).not.toContain('currentColor');
    expect(makiImageId('cafe', '#2563eb')).toBe('ws-maki-2563eb-cafe');
    expect(makiDataUrl('cafe', '#36a')).toContain(encodeURIComponent('fill="#3366aa"'));
  });

  it('draws rail, bus, and ferry glyphs', () => {
    expect(makiSvg('rail')).toContain('<path');
    expect(makiSvg('bus')).toContain('<path');
    expect(makiSvg('ferry')).toContain('<path');
  });
});

