import { describe, expect, it } from 'vitest';
import { haversineKm } from '../../../utils/distance';
import { routeHex, routeHexSvg } from '../../../utils/logistics/route-hex';
import { STREET_DIP_ROUTE, US_ROUTES } from '../us-route-fixtures';

const AUSTIN_DRIVE = 'Austin · 20 min drive';

describe('route hex', () => {
  it('draws the same icon for the same route', () => {
    const first = routeHex('Dallas → Houston', { color: '#be123c', spanKm: 360 });
    const again = routeHex('Dallas → Houston', { color: '#be123c', spanKm: 360 });
    expect(again).toEqual(first);
    expect(routeHexSvg(again)).toBe(routeHexSvg(first));
  });

  it('uses the route color and grows with the route length', () => {
    const short = routeHex('Seattle → Portland', { color: '#7c3aed', spanKm: 230 });
    const long = routeHex('Denver → Salt Lake City', { color: '#4d7c0f', spanKm: 620 });
    expect(short.color).toBe('#7c3aed');
    expect(long.color).toBe('#4d7c0f');
    expect(long.size).toBeGreaterThan(short.size);
    expect(routeHexSvg(short)).toContain('width="22" height="22"');
    expect(routeHexSvg(long)).toContain('width="22" height="22"');
    expect(routeHexSvg(short)).not.toBe(routeHexSvg(long));
    expect(short.size).toBeGreaterThanOrEqual(11);
    expect(long.size).toBeLessThanOrEqual(22);
  });

  it('draws the hex inside a round white circle, with no stroke', () => {
    const mark = routeHex('Dallas → Houston', { color: '#be123c' });
    const svg = routeHexSvg(mark);
    expect(mark.band).toBeGreaterThanOrEqual(1);
    expect(mark.band).toBeLessThanOrEqual(3);
    expect(mark.turn).toBeGreaterThanOrEqual(0);
    expect(mark.turn).toBeLessThanOrEqual(5);
    expect(svg).toContain('<circle cx="18" cy="18" r="17" fill="#ffffff"/>');
    expect(svg).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(svg.match(/<polygon /g)).toHaveLength(2);
    expect(svg).not.toContain('stroke');
  });

  it('stays different when two routes share a color', () => {
    const losAngeles = routeHex('Los Angeles → San Francisco', { color: '#2563eb', spanKm: 560 });
    const austin = routeHex(AUSTIN_DRIVE, { color: '#2563eb', spanKm: 40 });
    expect([losAngeles.band, losAngeles.turn]).not.toEqual([austin.band, austin.turn]);
    expect(routeHexSvg({ ...austin, size: losAngeles.size })).not.toBe(routeHexSvg(losAngeles));
  });

  it('keeps listed routes distinct after color and length are applied', () => {
    const marks = US_ROUTES.map((route) => {
      const spanKm = haversineKm([route.from[1], route.from[0]])([route.to[1], route.to[0]]);
      return routeHexSvg(routeHex(route.name, { color: route.color, spanKm }));
    });
    marks.push(routeHexSvg(routeHex(STREET_DIP_ROUTE, { spanKm: 2 })));
    marks.push(routeHexSvg(routeHex(AUSTIN_DRIVE, { color: '#2563eb', spanKm: 30 })));
    expect(new Set(marks).size).toBe(marks.length);
  });

  it('builds a colored svg at the route size', () => {
    const mark = routeHex('Miami → Orlando', { color: '#36a', spanKm: 400 });
    const svg = routeHexSvg(mark);
    expect(mark.color).toBe('#3366aa');
    expect(svg).toContain('width="22" height="22"');
    expect(svg).toContain(`fill="${mark.color}"`);
    expect(svg.startsWith('<svg ')).toBe(true);
  });

  it('picks a color and size when the route has neither', () => {
    const mark = routeHex('pasted-replay');
    expect(mark.color).toMatch(/^#[0-9a-f]{6}$/);
    expect(mark.size).toBeGreaterThanOrEqual(11);
    expect(mark.size).toBeLessThanOrEqual(21);
  });
});
