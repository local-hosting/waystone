import { relFromRoot } from '../../host/adapters/root.js';

/** Path relative to repo root for logs. */
export function dataRel(absPath: string): string {
  return relFromRoot(absPath);
}
