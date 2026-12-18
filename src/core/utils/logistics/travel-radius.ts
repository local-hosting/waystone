import { travelerFor } from './traveler';

const KM_TO_MILES = 0.621371;

/**
 * Estimate travel radius in meters from time and mode.
 */
export function estimateTravelRadiusMeters(timeMinutes: number, mode: string): number {
  return travelerFor(mode).distanceMeters(timeMinutes * 60 * 1000);
}

/**
 * Estimate travel radius in miles from time and mode.
 */
export function estimateTravelRadiusMiles(timeMinutes: number, mode: string): number {
  return (estimateTravelRadiusMeters(timeMinutes, mode) / 1000) * KM_TO_MILES;
}
