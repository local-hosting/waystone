/**
 * Day, night, and time of day for a map clock.
 * Bands follow the daylight clock: night, sunrise, day, sunset.
 * Phases follow the daylight world's hour ranges.
 */

const MINUTES_PER_DAY = 24 * 60;

export type TimeOfDayPhase =
  | 'midnight'
  | 'lateNight'
  | 'preDawn'
  | 'morning'
  | 'lateMorning'
  | 'lunch'
  | 'earlyAfternoon'
  | 'lateAfternoon'
  | 'evening'
  | 'nightShift';

export type DaylightIcon = 'moon' | 'sunrise' | 'sun' | 'sunset';

export type DaylightView = {
  phase: TimeOfDayPhase;
  label: string;
  icon: DaylightIcon;
  color: string;
  /** Fraction of this day already elapsed, from 0 to 1. */
  progress: number;
  /** Sky wash laid over the map. */
  wash: string;
};

type Rgba = { r: number; g: number; b: number; a: number };

const PHASE_LABEL: Record<TimeOfDayPhase, string> = {
  midnight: 'Midnight',
  lateNight: 'Late night',
  preDawn: 'Pre-dawn',
  morning: 'Morning',
  lateMorning: 'Late morning',
  lunch: 'Midday',
  earlyAfternoon: 'Afternoon',
  lateAfternoon: 'Late afternoon',
  evening: 'Evening',
  nightShift: 'Night',
};

const SKY: ReadonlyArray<{ hour: number; rgba: Rgba }> = [
  { hour: 0, rgba: { r: 10, g: 16, b: 48, a: 0.55 } },
  { hour: 4, rgba: { r: 28, g: 24, b: 72, a: 0.42 } },
  { hour: 6, rgba: { r: 255, g: 140, b: 40, a: 0.28 } },
  { hour: 8, rgba: { r: 255, g: 214, b: 80, a: 0.1 } },
  { hour: 10, rgba: { r: 255, g: 255, b: 255, a: 0 } },
  { hour: 16, rgba: { r: 255, g: 170, b: 50, a: 0.14 } },
  { hour: 18, rgba: { r: 255, g: 110, b: 30, a: 0.3 } },
  { hour: 20, rgba: { r: 40, g: 32, b: 88, a: 0.36 } },
  { hour: 22, rgba: { r: 12, g: 18, b: 52, a: 0.5 } },
  { hour: 24, rgba: { r: 10, g: 16, b: 48, a: 0.55 } },
];

export function clockHour(minutes: number): number {
  const wrapped = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return wrapped / 60;
}

export function timeOfDayPhase(minutes: number): TimeOfDayPhase {
  const hour = clockHour(minutes);
  if (hour < 1) return 'midnight';
  if (hour < 3) return 'lateNight';
  if (hour < 6) return 'preDawn';
  if (hour < 10) return 'morning';
  if (hour < 12) return 'lateMorning';
  if (hour < 14) return 'lunch';
  if (hour < 17) return 'earlyAfternoon';
  if (hour < 19) return 'lateAfternoon';
  if (hour < 22) return 'evening';
  return 'nightShift';
}

export function daylightIcon(minutes: number): { icon: DaylightIcon; color: string } {
  const hour = clockHour(minutes);
  if (hour < 6) return { icon: 'moon', color: '#B0C4DE' };
  if (hour < 8) return { icon: 'sunrise', color: '#FFA500' };
  if (hour < 16) return { icon: 'sun', color: '#FFD700' };
  if (hour < 20) return { icon: 'sunset', color: '#FF8C00' };
  return { icon: 'moon', color: '#B0C4DE' };
}

export function daylightView(minutes: number): DaylightView {
  const phase = timeOfDayPhase(minutes);
  const mark = daylightIcon(minutes);
  const hour = clockHour(minutes);
  return {
    phase,
    label: PHASE_LABEL[phase],
    icon: mark.icon,
    color: mark.color,
    progress: hour / 24,
    wash: skyWash(hour),
  };
}

function skyWash(hour: number): string {
  let previous = SKY[0] ?? { hour: 0, rgba: { r: 0, g: 0, b: 0, a: 0 } };
  for (const stop of SKY) {
    if (hour <= stop.hour) return mixWash(previous.rgba, stop.rgba, blend(previous.hour, stop.hour, hour));
    previous = stop;
  }
  return mixWash(previous.rgba, previous.rgba, 0);
}

function blend(fromHour: number, toHour: number, hour: number): number {
  const span = toHour - fromHour;
  if (span === 0) return 0;
  return (hour - fromHour) / span;
}

function mixWash(from: Rgba, to: Rgba, t: number): string {
  const mix = (start: number, end: number) => Math.round(start + (end - start) * t);
  const alpha = from.a + (to.a - from.a) * t;
  return `rgba(${mix(from.r, to.r)}, ${mix(from.g, to.g)}, ${mix(from.b, to.b)}, ${alpha.toFixed(3)})`;
}
