/**
 * Trustbase data home for publish — same as CLI (`~/.trustbase`, overridable via `TRUSTBASE_DATA_HOME`).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { DATA_HOME_ENV, resolveDataHome } from '@trustbase/core/storage';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';

export { DATA_HOME_ENV };

/** Ensure Trustbase storage exists; honours `TRUSTBASE_DATA_HOME` when set. */
export function ensureTrustbaseDataHome(): string {
  const root = resolveDataHome();
  fs.mkdirSync(root, { recursive: true });
  return root;
}

/** Sibling Trustbase monorepo (for `yarn workspace @trustbase/cli exec …`). */
export function resolveTrustbaseMonorepoRoot(): string {
  return path.resolve(GEO_PIPELINE_ROOT, '../trustbase/trustbase');
}
