/**
 * DMA → ZIP helpers via @local-hosting/waystone/crosswalk dmaToZips table.
 */

import { zipsInDma } from '@local-hosting/waystone/crosswalk';
import { canonicalDmaSlug } from '../crosswalk/county-dma-index.js';

type H3ZipIndex = Record<string, string[]>;

export function toZip5(zip: string): string | null {
  const digits = String(zip).replace(/\D/g, '');
  if (!digits) return null;
  const five = digits.slice(0, 5).padStart(5, '0');
  return /^\d{5}$/.test(five) ? five : null;
}

export function zipsForDmaSlug(slug: string): Set<string> {
  const dmaSlug = canonicalDmaSlug(slug);
  const zips = new Set<string>();
  for (const zip of zipsInDma(dmaSlug)) {
    const normalized = toZip5(zip);
    if (normalized) zips.add(normalized);
  }
  return zips;
}

export function allZipsFromIndex(index: H3ZipIndex): string[] {
  const zips = new Set<string>();
  for (const list of Object.values(index)) {
    for (const z of list) {
      const zip = toZip5(z);
      if (zip) zips.add(zip);
    }
  }
  return [...zips].sort();
}
