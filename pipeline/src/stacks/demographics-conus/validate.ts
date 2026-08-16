import * as fs from 'node:fs';
import * as path from 'node:path';
import { DEMOGRAPHICS_BUILD } from '../../repo-paths.js';
import { readJson } from '../../fs/io.js';
import { stepLog } from '../../pipeline/log.js';
import type { StackContext } from '../../pipeline/types.js';
import { assertCatalogExists } from '../validate-utils.js';

export function validateDemographicsConus(_ctx?: StackContext): void {
  const log = stepLog('validate', 'demographics-conus');
  assertCatalogExists(DEMOGRAPHICS_BUILD, 'demographics-conus');

  const cellsDir = path.join(DEMOGRAPHICS_BUILD, 'cells');
  if (!fs.existsSync(cellsDir)) {
    throw new Error(`validate: missing cells dir ${cellsDir}`);
  }
  const catalog = readJson<{ cellCount?: number; missingShard?: number; zipCount?: number }>(
    path.join(DEMOGRAPHICS_BUILD, 'catalog.json')
  );
  const cellFiles = fs.readdirSync(cellsDir).filter((f) => f.endsWith('.json'));
  if (cellFiles.length === 0) {
    throw new Error('validate: demographics-conus has no cell shards');
  }
  if (catalog.cellCount !== undefined && catalog.cellCount !== cellFiles.length) {
    throw new Error(
      `validate: catalog cellCount ${catalog.cellCount} != ${cellFiles.length} files on disk`
    );
  }

  log.dir('cells', cellsDir, (name) => name.endsWith('.json'));
  log.line(`catalog: ${catalog.zipCount ?? '?'} ZIP rows in ${catalog.cellCount ?? cellFiles.length} cells`);
  if (catalog.missingShard && catalog.missingShard > 0) {
    log.warn(`${catalog.missingShard} ZIP rows skipped at shard time (no H3)`);
  }

  log.done('demographics build ok');
}
