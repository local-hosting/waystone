import { describe, expect, it } from 'vitest';
import {
  calendarFor,
  createMapCalendar,
  formatMapClock,
  advanceMapCalendar,
} from '../../../utils/calendar';
import { daylightView, timeOfDayPhase } from '../../../utils/calendar/daylight';

describe('map calendar', () => {
  it('opens each map on day 1 at 07:50', () => {
    const calendar = createMapCalendar();
    expect(calendar.day.index).toBe(1);
    expect(formatMapClock(calendar.day.clock.minutes)).toBe('07:50');
    expect(daylightView(calendar.day.clock.minutes).icon).toBe('sunrise');
    expect(daylightView(calendar.day.clock.minutes).label).toBe('Morning');
  });

  it('advances the clock by the time spent driving', () => {
    const started = createMapCalendar();
    const driven = advanceMapCalendar(started, 20 * 60 * 1000);
    expect(driven.day.index).toBe(1);
    expect(formatMapClock(driven.day.clock.minutes)).toBe('08:10');
    expect(daylightView(driven.day.clock.minutes).icon).toBe('sun');
  });

  it('rolls the clock onto the next day', () => {
    const late = createMapCalendar(1, 23 * 60 + 50);
    const next = advanceMapCalendar(late, 20 * 60 * 1000);
    expect(next.day.index).toBe(2);
    expect(formatMapClock(next.day.clock.minutes)).toBe('00:10');
    expect(timeOfDayPhase(next.day.clock.minutes)).toBe('midnight');
    expect(daylightView(next.day.clock.minutes).icon).toBe('moon');
  });

  it('keeps the playback rate the vehicle follows', () => {
    const calendar = calendarFor({ id: 'rate' });
    expect(calendar.rate()).toBe(1);
    calendar.setRate(5);
    expect(calendar.rate()).toBe(5);
    calendar.setRate(0.25);
    expect(calendar.rate()).toBe(0.25);
    calendar.setRate(0);
    expect(calendar.rate()).toBe(0);
  });

  it('keeps a separate calendar on each map', () => {
    const first = calendarFor({});
    const second = calendarFor({});
    first.advance(20 * 60 * 1000);
    expect(formatMapClock(first.read().day.clock.minutes)).toBe('08:10');
    expect(formatMapClock(second.read().day.clock.minutes)).toBe('07:50');
    const map = {};
    expect(calendarFor(map)).toBe(calendarFor(map));
  });
});

describe('daylight', () => {
  it('marks night, sunrise, day, and sunset', () => {
    expect(daylightView(3 * 60)).toMatchObject({ icon: 'moon', phase: 'preDawn', label: 'Pre-dawn' });
    expect(daylightView(7 * 60)).toMatchObject({ icon: 'sunrise', phase: 'morning' });
    expect(daylightView(12 * 60)).toMatchObject({ icon: 'sun', phase: 'lunch', label: 'Midday' });
    expect(daylightView(18 * 60)).toMatchObject({ icon: 'sunset', phase: 'lateAfternoon' });
    expect(daylightView(22 * 60)).toMatchObject({ icon: 'moon', phase: 'nightShift', label: 'Night' });
    expect(daylightView(3 * 60).wash).not.toBe(daylightView(12 * 60).wash);
  });
});
