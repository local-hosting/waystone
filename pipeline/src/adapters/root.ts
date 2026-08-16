import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Doppler platform pipeline root (`packages/pipeline`; legacy folder names: geo-pipeline, doppler). */
export const GEO_PIPELINE_ROOT = path.resolve(__dirname, '../..');

/** Adapter checkout root — code + colocated data/staging/deliver. */
export function adapterRoot(adapterId: string): string {
  return path.join(GEO_PIPELINE_ROOT, 'adapters', adapterId);
}

export function relFromRoot(absPath: string): string {
  if (absPath.startsWith(GEO_PIPELINE_ROOT)) {
    return path.relative(GEO_PIPELINE_ROOT, absPath);
  }
  return absPath;
}
