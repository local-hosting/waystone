/**
 * Runtime ZIP→state lookup for browse parent paths (browser-safe, no Node fs).
 */

import type { UsStateAbbr } from './zip-to-state.js';

let zipStateLookup: Record<string, UsStateAbbr> = {};

export function setZipStateLookup(map: Record<string, UsStateAbbr>): void {
  zipStateLookup = map;
}

export function stateAbbrFromZipCode(zip: string): UsStateAbbr | null {
  const normalized = zip.trim();
  if (normalized.length !== 5) return null;
  return zipStateLookup[normalized] ?? null;
}
