/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it } from 'vitest';
import { calendarFor } from '../../../../core/utils/calendar/index.ts';
import { createClockControl } from '../../../components/controls/create-clock-control';
import '../../../components/controls/clock-control';

describe('map clock', () => {
  it('shows the day and moves the clock and sky when time passes', () => {
    const owner = {};
    const calendar = calendarFor(owner);
    const container = document.createElement('div');
    const control = createClockControl({ owner: () => owner });
    const root = control.onAdd({ getContainer: () => container });

    expect(root.querySelector('.ws-clock-time')?.textContent).toBe('07:50');
    expect(root.querySelector('.ws-clock-day')?.textContent).toBe('Day 1');
    expect(root.querySelector('.ws-clock-phase')?.textContent).toBe('Morning');
    expect(root.dataset.icon).toBe('sunrise');
    expect(root.querySelector('.ws-clock-progress')).toBeNull();
    const ring = root.querySelector('.ws-clock-ring-value') as SVGCircleElement;
    expect(ring.style.stroke).toBe('#FFA500');
    const sunriseOffset = ring.style.strokeDashoffset;
    const speed = root.querySelector('.ws-clock-rate');
    expect(speed).toBeInstanceOf(HTMLSelectElement);
    expect((speed as HTMLSelectElement).value).toBe('1');
    expect(speed?.querySelectorAll('option').length).toBe(7);
    const wash = container.querySelector('.ws-daylight');
    expect(wash).toBeInstanceOf(HTMLElement);
    const nightWash = (wash as HTMLElement).style.background;

    calendar.advance(20 * 60 * 1000);

    expect(root.querySelector('.ws-clock-time')?.textContent).toBe('08:10');
    expect(root.dataset.icon).toBe('sun');
    expect(root.dataset.phase).toBe('morning');
    expect(ring.style.stroke).toBe('#FFD700');
    expect(ring.style.strokeDashoffset).not.toBe(sunriseOffset);
    expect((wash as HTMLElement).style.background).not.toBe(nightWash);

    (speed as HTMLSelectElement).value = '5';
    speed?.dispatchEvent(new Event('change'));
    expect(calendar.rate()).toBe(5);

    control.onRemove();
    expect(container.querySelector('.ws-daylight')).toBeNull();
  });

  it('renders in place when pointed at a map outside the corner', () => {
    const map = document.createElement('div');
    map.id = 'clock-host-map';
    const container = document.createElement('div');
    Object.assign(map, { getMap: () => ({ getContainer: () => container }) });
    const clock = document.createElement('ws-control-clock');
    clock.setAttribute('map', 'clock-host-map');
    document.body.append(map, clock);

    expect(clock.querySelector('.ws-clock-time')?.textContent).toBe('07:50');
    expect(container.querySelector('.ws-daylight')).toBeInstanceOf(HTMLElement);
    expect(map.querySelector('.ws-clock')).toBeNull();

    clock.remove();
    map.remove();
  });
});
