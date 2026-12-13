import { describe, expect, it } from 'vitest';
import { routeStopInk } from '../../../components/elements/route.ts';

describe('route arrival mark', () => {
  it('inverts only the final stop once the vehicle arrives', () => {
    expect(routeStopInk(0, 3, 1, '#2563eb')).toEqual({ fill: '#ffffff', icon: '#2563eb' });
    expect(routeStopInk(2, 3, 0.5, '#2563eb')).toEqual({ fill: '#ffffff', icon: '#2563eb' });
    expect(routeStopInk(2, 3, 1, '#2563eb')).toEqual({ fill: '#2563eb', icon: '#ffffff' });
  });
});
