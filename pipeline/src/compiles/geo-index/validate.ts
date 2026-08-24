import * as fs from 'node:fs';
import * as path from 'node:path';
import { GEO_INDEX_BUILD, GEO_PIPELINE_ROOT } from '../../repo-paths.js';
import { shortPath, stepLog } from '../../pipeline/log.js';
import type { CompileContext } from '../../pipeline/types.js';
import { assertCatalogExists } from '../validate-utils.js';

export function validateGeoIndex(_ctx?: CompileContext): void {
  const log = stepLog('validate', 'geo-index');
  assertCatalogExists(GEO_INDEX_BUILD, 'geo-index');

  const crosswalksDir = path.join(GEO_INDEX_BUILD, 'crosswalks');
  for (const name of ['h3-r5-to-zips.json', 'h3-r3-to-zips.json', 'h3-r4-to-zips.json', 'meta.json']) {
    const file = path.join(crosswalksDir, name);
    if (!fs.existsSync(file)) {
      throw new Error(`validate geo-index: missing crosswalk ${file}`);
    }
    log.file(name.replace(/\.json$/, ''), file);
  }

  log.line(`${shortPath(crosswalksDir, GEO_PIPELINE_ROOT)} ok`);
  log.done('geo-index build ok');
}
