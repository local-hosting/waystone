import * as fs from 'fs';
import { enrichmentAdapterPaths } from './paths.js';

export function cleanEnrichment(): void {
  for (const dir of [enrichmentAdapterPaths.data, enrichmentAdapterPaths.staging]) {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
}
