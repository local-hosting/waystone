import * as fs from 'node:fs';
import * as path from 'node:path';
import { GEOREF_BUILD, GEO_PIPELINE_ROOT } from '../../repo-paths.js';
import { shortPath, stepLog } from '../../pipeline/log.js';
import type { CompileContext } from '../../pipeline/types.js';
import { assertCatalogExists } from '../validate-utils.js';

export function validateGeorefConus(_ctx?: CompileContext): void {
  const log = stepLog('validate', 'us-geo-index');
  assertCatalogExists(GEOREF_BUILD, 'us-geo-index');

  const crosswalksDir = path.join(GEOREF_BUILD, 'crosswalks');
  const requiredCrosswalks = ['h3-r5-to-zips.json', 'zip-to-h3-r5.json'];
  for (const name of requiredCrosswalks) {
    const file = path.join(crosswalksDir, name);
    if (!fs.existsSync(file)) {
      throw new Error(`validate: missing crosswalk ${file}`);
    }
    log.file(name.replace(/\.json$/, ''), file);
  }

  const crosswalkCount = fs
    .readdirSync(crosswalksDir)
    .filter((name) => name.endsWith('.json')).length;
  log.line(`${crosswalkCount} crosswalk files under ${shortPath(crosswalksDir, GEO_PIPELINE_ROOT)}`);

  const countiesShape = path.join(GEOREF_BUILD, 'shapes/counties/all.json');
  if (!fs.existsSync(countiesShape)) {
    throw new Error(`validate: missing derived shape ${countiesShape} — run derive`);
  }
  log.file('shapes/counties', countiesShape);

  const catalogPath = path.join(GEOREF_BUILD, 'catalog.json');
  log.file('catalog', catalogPath);
  log.done('georef build ok');
}
