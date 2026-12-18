import { describe, expect, it } from 'vitest';
import { DRIVING } from '../../../utils/logistics/traveler';
import { createRouteVehicle } from '../../../utils/logistics/route-vehicle';

describe('route vehicle', () => {
  const north = [[0, 0], [0, 0.009]] as const;

  it('stays at the start until the clock starts', () => {
    const vehicle = createRouteVehicle(DRIVING, north);
    const place = vehicle.place(10_000);
    expect(place.progress).toBe(0);
    expect(place.position[1]).toBe(0);
    expect(place.done).toBe(false);
  });

  it('covers a kilometer of driving in 40 seconds', () => {
    const vehicle = createRouteVehicle(DRIVING, north);
    expect(vehicle.marker).toBe('▲');
    expect(vehicle.pathMeters).toBeGreaterThan(900);
    expect(vehicle.pathMeters).toBeLessThan(1100);
    vehicle.start(0);
    const halfway = vehicle.place(20_000);
    expect(halfway.progress).toBeGreaterThan(0.45);
    expect(halfway.progress).toBeLessThan(0.55);
    expect(halfway.position[1]).toBeGreaterThan(0.004);
    expect(halfway.bearing).toBeCloseTo(0, 0);
    const corner: [number, number][] = [[0, 0], [0, 0.01], [0.01, 0.01]];
    const turning = createRouteVehicle(DRIVING, corner);
    turning.start(0);
    const beforeTurn = turning.place(turning.pathMeters / DRIVING.metersPerSecond * 0.4 * 1000);
    const afterTurn = turning.place(turning.pathMeters / DRIVING.metersPerSecond * 0.7 * 1000);
    expect(beforeTurn.bearing).toBeCloseTo(0, 0);
    expect(afterTurn.bearing).toBeCloseTo(90, 0);
    expect(vehicle.place(40_000).progress).toBeGreaterThan(0.95);
    const arrived = vehicle.place(48_000);
    expect(arrived.done).toBe(true);
    expect(arrived.progress).toBe(1);
    expect(vehicle.kilometersPerHour).toBe(90);
  });

  it('follows a faster road duration when one is supplied', () => {
    const vehicle = createRouteVehicle(DRIVING, north, { durationMs: 36_000 });
    expect(vehicle.kilometersPerHour).toBeGreaterThan(90);
    expect(vehicle.kilometersPerHour).toBeLessThan(110);
    vehicle.start(0);
    expect(vehicle.place(18_000).progress).toBeCloseTo(0.5, 2);
    expect(vehicle.place(18_000).elapsedMs).toBe(18_000);
    const arrived = vehicle.place(36_000);
    expect(arrived.done).toBe(true);
    expect(arrived.elapsedMs).toBe(36_000);
    expect(vehicle.place(50_000).elapsedMs).toBe(36_000);
  });

  it('finishes a drive five times sooner at 5x', () => {
    let rate = 1;
    const vehicle = createRouteVehicle(DRIVING, north, {
      durationMs: 20 * 60 * 1000,
      rate: () => rate,
    });
    vehicle.start(0);
    expect(vehicle.place(60_000).progress).toBeCloseTo(60_000 / (20 * 60 * 1000), 2);
    rate = 5;
    const sped = vehicle.place(60_000 + 4 * 60 * 1000);
    expect(sped.done).toBe(true);
    expect(sped.elapsedMs).toBe(20 * 60 * 1000);
  });
});
