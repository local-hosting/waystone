/**
 * SHA-256 platform seed entropy — Web Crypto (browser + Node), no node:crypto.
 */

import { platformSeed } from './constants.js';

/** 32-byte entropy for Trustbase `Mnemonic.fromEntropy`. */
export async function platformSeedEntropy(seedSuffix: string): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(platformSeed(seedSuffix));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return new Uint8Array(digest);
}
