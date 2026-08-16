import * as fs from 'node:fs';
import * as path from 'node:path';
import { PLATFORM_GEO_BUILD } from '../../repo-paths.js';
import { readJson } from '../../fs/io.js';
import { stepLog } from '../../pipeline/log.js';
import type { StackContext } from '../../pipeline/types.js';

export function validatePlatformGeo(_ctx?: StackContext): void {
  const log = stepLog('validate', 'platform-geo');
  const manifestPath = path.join(PLATFORM_GEO_BUILD, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`validate: missing ${manifestPath}`);
  }
  const manifest = readJson<{ packageId?: string; layers?: unknown[] }>(manifestPath);
  if (manifest.packageId !== 'platform-geo') {
    throw new Error(
      `validate: expected packageId "platform-geo", got "${manifest.packageId ?? '(none)'}"`
    );
  }

  log.file('manifest', manifestPath);
  if (Array.isArray(manifest.layers)) {
    log.line(`${manifest.layers.length} layers declared`);
  }
  log.done('platform-geo build ok');
}
