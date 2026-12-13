import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  createRoutePresence,
  presenceAlong,
  routePresenceFor,
  stopsAlongLine,
  type RouteLeg,
} from '../../../utils/logistics/route-presence';

const leg: RouteLeg = {
  from: { name: 'Dallas', at: [-96.797, 32.7767] },
  to: { name: 'Houston', at: [-95.3698, 29.7604] },
};

describe('route presence', () => {
  it('is a visit at either end and transit in between', () => {
    expect(presenceAlong(leg, 0)).toMatchObject({ mode: 'visiting', place: leg.from });
    expect(presenceAlong(leg, 1)).toMatchObject({ mode: 'visiting', place: leg.to });
    expect(presenceAlong(leg, 0.4)).toMatchObject({
      mode: 'transit',
      from: leg.from,
      to: leg.to,
      progress: 0.4,
    });
  });

  it('notifies when the traveler leaves and when they arrive', () => {
    const presence = createRoutePresence();
    const seen: string[] = [];
    presence.subscribe((next) => {
      seen.push(next.mode === 'visiting' ? `visit:${next.place.name}` : 'transit');
    });
    presence.follow(leg, 0);
    presence.follow(leg, 0.2);
    presence.follow(leg, 0.8);
    presence.follow(leg, 1);
    expect(seen).toEqual(['visit:Dallas', 'transit', 'transit', 'visit:Houston']);
    expect(presence.read()).toMatchObject({ mode: 'visiting', place: { name: 'Houston' } });
  });

  it('visits each stop along the road and is in transit between them', () => {
    const course: RouteLeg = {
      from: { name: 'Dallas', at: [-96.8, 32.8], along: 0 },
      to: { name: 'Houston', at: [-95.4, 29.8], along: 1 },
      visit: 0.05,
      stops: [
        { name: 'Dallas', at: [-96.8, 32.8], along: 0 },
        { name: 'Stop 2', at: [-96.2, 31.5], along: 0.5 },
        { name: 'Houston', at: [-95.4, 29.8], along: 1 },
      ],
    };
    expect(presenceAlong(course, 0)).toMatchObject({ mode: 'visiting', place: { name: 'Dallas' } });
    expect(presenceAlong(course, 0.04)).toMatchObject({ mode: 'visiting', place: { name: 'Dallas' } });
    expect(presenceAlong(course, 0.25)).toMatchObject({ mode: 'transit', from: { name: 'Dallas' }, to: { name: 'Stop 2' } });
    expect(presenceAlong(course, 0.5)).toMatchObject({ mode: 'visiting', place: { name: 'Stop 2' } });
    expect(presenceAlong(course, 0.75)).toMatchObject({ mode: 'transit', from: { name: 'Stop 2' }, to: { name: 'Houston' } });
    expect(presenceAlong(course, 1)).toMatchObject({ mode: 'visiting', place: { name: 'Houston' } });
  });

  it('names the dots between the two cities as stops', () => {
    const course = stopsAlongLine(
      [[-96.8, 32.8], [-96.8, 33.7]],
      { from: 'Dallas', to: 'Houston' },
    );
    const names = course.stops?.map((stop) => stop.name) ?? [];
    expect(names[0]).toBe('Dallas');
    expect(names[names.length - 1]).toBe('Houston');
    expect(names).toContain('Gas Station');
    expect(course.stops?.[1]?.geotype).toBe('gas_station');
    expect(course.stops?.[1]?.maki).toBe('fuel');
    const catalogRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../../geotypes');
    const slugsFile = resolve(catalogRoot, 'src/slugs.ts');
    if (existsSync(slugsFile)) {
      const catalog = readFileSync(slugsFile, 'utf8');
      for (const stop of course.stops ?? []) {
        expect(catalog).toContain(`'${stop.geotype}'`);
      }
    }
    const makiFile = resolve(catalogRoot, 'data/maki-by-slug.yml');
    if (existsSync(makiFile)) {
      const icons = new Map<string, string>();
      for (const line of readFileSync(makiFile, 'utf8').split('\n')) {
        const match = /^([a-z0-9_]+):\s+([a-z0-9-]+)\s*$/.exec(line);
        if (match?.[1] && match[2]) icons.set(match[1], match[2]);
      }
      for (const stop of course.stops ?? []) {
        expect(stop.maki).toBe(icons.get(stop.geotype ?? ''));
      }
    }
  });

  it('keeps a separate presence on each map', () => {
    const first = routePresenceFor({});
    const second = routePresenceFor({});
    first.follow(leg, 0.5);
    expect(first.read()?.mode).toBe('transit');
    expect(second.read()).toBeNull();
    const map = {};
    expect(routePresenceFor(map)).toBe(routePresenceFor(map));
  });
});
