import { relFromRoot } from '../../src/adapters/root.js';

/** Path relative to repo root for logs. */
export function dataRel(absPath: string): string {
  return relFromRoot(absPath);
}
