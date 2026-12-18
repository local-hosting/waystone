/**
 * One calendar per map. A day holds the clock for that day.
 * Travel advances the clock by story time: twenty minutes of driving is twenty minutes here.
 */

const MINUTES_PER_DAY = 24 * 60;

/** Day 1 opens in the sunrise hour, matching a morning start of work. */
export const MAP_DAY_START_MINUTES = 7 * 60 + 50;

export type MapClock = {
  /** Minutes after midnight on this day. Range is [0, 1440). */
  minutes: number;
};

export type MapDay = {
  /** 1-based day on this map. */
  index: number;
  clock: MapClock;
};

export type MapCalendar = {
  day: MapDay;
};

export type MapCalendarListener = (calendar: MapCalendar) => void;

export type MapCalendarHandle = {
  read: () => MapCalendar;
  /**
   * How fast the drive plays. 1 keeps a 20 minute drive at 20 real minutes.
   * 5 finishes that drive in 4 real minutes. The vehicle reads this every frame.
   */
  rate: () => number;
  setRate: (rate: number) => void;
  /** Move the clock by story milliseconds already scaled for the playback rate. */
  advance: (elapsedMs: number) => MapCalendar;
  subscribe: (listener: MapCalendarListener) => () => void;
};

export function createMapCalendar(
  dayIndex = 1,
  minutes = MAP_DAY_START_MINUTES,
): MapCalendar {
  return calendarFrom(dayIndex, minutes);
}

export function advanceMapCalendar(calendar: MapCalendar, elapsedMs: number): MapCalendar {
  if (!Number.isFinite(elapsedMs) || elapsedMs === 0) return calendar;
  return calendarFrom(calendar.day.index, calendar.day.clock.minutes + elapsedMs / 60_000);
}

export function formatMapClock(minutes: number): string {
  const wrapped = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(wrapped / 60);
  const mins = Math.floor(wrapped % 60);
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function createMapCalendarHandle(initial?: MapCalendar): MapCalendarHandle {
  let calendar = initial ? calendarFrom(initial.day.index, initial.day.clock.minutes) : createMapCalendar();
  let rate = 1;
  const listeners = new Set<MapCalendarListener>();

  return {
    read: () => copyCalendar(calendar),
    rate: () => rate,
    setRate(next: number): void {
      if (!Number.isFinite(next) || next < 0) return;
      rate = next;
    },
    advance(elapsedMs: number): MapCalendar {
      const next = advanceMapCalendar(calendar, elapsedMs);
      if (
        next.day.index === calendar.day.index &&
        next.day.clock.minutes === calendar.day.clock.minutes
      ) {
        return copyCalendar(calendar);
      }
      calendar = next;
      for (const listener of listeners) listener(copyCalendar(calendar));
      return copyCalendar(calendar);
    },
    subscribe(listener: MapCalendarListener): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const calendars = new WeakMap<object, MapCalendarHandle>();

/** The calendar that belongs to this map. A second map gets its own day and clock. */
export function calendarFor(owner: object, initial?: MapCalendar): MapCalendarHandle {
  const existing = calendars.get(owner);
  if (existing) return existing;
  const handle = createMapCalendarHandle(initial);
  calendars.set(owner, handle);
  return handle;
}

function calendarFrom(dayIndex: number, minutes: number): MapCalendar {
  const placed = placeOnCalendar(dayIndex, minutes);
  return { day: { index: placed.index, clock: { minutes: placed.minutes } } };
}

function placeOnCalendar(dayIndex: number, minutes: number): { index: number; minutes: number } {
  let index = Number.isFinite(dayIndex) ? Math.floor(dayIndex) : 1;
  let minute = Number.isFinite(minutes) ? minutes : MAP_DAY_START_MINUTES;
  if (minute >= MINUTES_PER_DAY || minute < 0) {
    const days = Math.floor(minute / MINUTES_PER_DAY);
    index += days;
    minute -= days * MINUTES_PER_DAY;
  }
  if (index < 1) return { index: 1, minutes: 0 };
  return { index, minutes: minute };
}

function copyCalendar(calendar: MapCalendar): MapCalendar {
  return {
    day: {
      index: calendar.day.index,
      clock: { minutes: calendar.day.clock.minutes },
    },
  };
}
