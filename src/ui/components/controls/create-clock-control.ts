/**
 * Map clock. Shows the map's day, the time on that day, and the daylight mark.
 * A wash on the map follows night, sunrise, day, and sunset.
 */

import { calendarFor, daylightView, formatMapClock, type MapCalendar } from '../../../core/utils/calendar/index.ts';
import type { DaylightIcon } from '../../../core/utils/calendar/daylight.ts';

export type ClockMap = {
  getContainer?: () => HTMLElement;
};

export type ClockControl = {
  onAdd: (map: ClockMap) => HTMLElement;
  onRemove: () => void;
};

const CLOCK_RATES = [0.25, 0.5, 1, 1.5, 2, 2.5, 5] as const;
const RING_RADIUS = 10;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const ICON_MARKUP: Record<DaylightIcon, string> = {
  sun: '<circle cx="8" cy="8" r="3.1" fill="currentColor"/><g stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M8 1.1v2M8 12.9v2M1.1 8h2M12.9 8h2M3.1 3.1l1.5 1.5M11.4 11.4l1.5 1.5M12.9 3.1l-1.5 1.5M4.6 11.4l-1.5 1.5"/></g>',
  moon: '<path fill="currentColor" d="M9.1 1.5a6.1 6.1 0 1 0 5.1 9.5A4.9 4.9 0 1 1 9.1 1.5z"/>',
  sunrise:
    '<path fill="currentColor" d="M2.8 11.2h10.4a5.2 5.2 0 0 0-10.4 0z"/><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M1.6 13.4h12.8M8 1.2v2.1M3.3 4.1l1.4 1.4M12.7 4.1l-1.4 1.4"/></g>',
  sunset:
    '<path fill="currentColor" d="M2.8 9.2h10.4a5.2 5.2 0 0 0-10.4 0z"/><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M1.6 11.4h12.8M1.6 13.8h12.8"/></g>',
};

export function createClockControl(options: { owner: () => object }): ClockControl {
  const root = document.createElement('div');
  root.className = 'maplibregl-ctrl maplibregl-ctrl-group ws-clock';
  const row = document.createElement('div');
  row.className = 'ws-clock-row';
  const iconSlot = document.createElement('span');
  iconSlot.className = 'ws-clock-icon';
  iconSlot.setAttribute('aria-hidden', 'true');
  const ringValue = appendDayRing(iconSlot);
  const glyph = document.createElement('span');
  glyph.className = 'ws-clock-glyph';
  iconSlot.append(glyph);
  const time = document.createElement('span');
  time.className = 'ws-clock-time';
  const day = document.createElement('span');
  day.className = 'ws-clock-day';
  const rate = document.createElement('select');
  rate.className = 'ws-clock-rate';
  rate.title = 'Clock speed';
  rate.setAttribute('aria-label', 'Clock speed');
  for (const multiplier of CLOCK_RATES) {
    const option = document.createElement('option');
    option.value = String(multiplier);
    option.textContent = `${multiplier}x`;
    rate.append(option);
  }
  row.append(iconSlot, time, day, rate);
  const phase = document.createElement('div');
  phase.className = 'ws-clock-phase';
  root.append(row, phase);

  let wash: HTMLElement | null = null;
  let icon: DaylightIcon | null = null;
  let unsubscribe = () => {};
  let onRate = (_event: Event) => {};

  rate.addEventListener('mousedown', (event) => event.stopPropagation());
  rate.addEventListener('click', (event) => event.stopPropagation());

  function paint(calendar: MapCalendar): void {
    const view = daylightView(calendar.day.clock.minutes);
    const clockText = formatMapClock(calendar.day.clock.minutes);
    time.textContent = clockText;
    day.textContent = `Day ${calendar.day.index}`;
    phase.textContent = view.label;
    ringValue.style.stroke = view.color;
    ringValue.style.strokeDashoffset = String(RING_LENGTH * (1 - view.progress));
    iconSlot.style.color = view.color;
    if (icon !== view.icon) {
      icon = view.icon;
      glyph.innerHTML = `<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">${ICON_MARKUP[view.icon]}</svg>`;
    }
    root.dataset.phase = view.phase;
    root.dataset.icon = view.icon;
    root.setAttribute('aria-label', `Day ${calendar.day.index}, ${clockText}, ${view.label}`);
    if (!wash) return;
    wash.style.background = view.wash;
    wash.dataset.phase = view.phase;
    wash.dataset.icon = view.icon;
  }

  return {
    onAdd(map: ClockMap): HTMLElement {
      const calendar = calendarFor(options.owner());
      wash = ensureWash(map);
      rate.value = String(calendar.rate());
      rate.removeEventListener('change', onRate);
      onRate = () => calendar.setRate(Number(rate.value));
      rate.addEventListener('change', onRate);
      unsubscribe();
      unsubscribe = calendar.subscribe(paint);
      paint(calendar.read());
      return root;
    },
    onRemove(): void {
      rate.removeEventListener('change', onRate);
      onRate = () => {};
      unsubscribe();
      unsubscribe = () => {};
      wash?.remove();
      wash = null;
      icon = null;
    },
  };
}

function appendDayRing(host: HTMLElement): SVGCircleElement {
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('class', 'ws-clock-ring');
  ring.setAttribute('viewBox', '0 0 24 24');
  ring.setAttribute('aria-hidden', 'true');
  const track = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  track.setAttribute('class', 'ws-clock-ring-track');
  const value = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  value.setAttribute('class', 'ws-clock-ring-value');
  for (const circle of [track, value]) {
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '12');
    circle.setAttribute('r', String(RING_RADIUS));
  }
  value.style.strokeDasharray = String(RING_LENGTH);
  ring.append(track, value);
  host.append(ring);
  return value;
}

function ensureWash(map: ClockMap): HTMLElement | null {
  const container = map.getContainer?.();
  if (!container) return null;
  const existing = container.querySelector(':scope > .ws-daylight');
  if (existing instanceof HTMLElement) return existing;
  const created = document.createElement('div');
  created.className = 'ws-daylight';
  created.setAttribute('aria-hidden', 'true');
  container.append(created);
  return created;
}
