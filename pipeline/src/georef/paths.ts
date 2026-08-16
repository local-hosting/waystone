import * as fs from 'fs';
import * as path from 'path';
import {
  GEOREF_COUNTIES_DIR,
  GEOREF_NORMALIZED_DIR,
} from '../repo-paths.js';

function resolveCountySourcePath(): string {
  return path.join(GEOREF_COUNTIES_DIR, 'all.json');
}

export function resolveNormalizedCountiesPath(): string {
  return path.join(GEOREF_NORMALIZED_DIR, 'counties/all.json');
}

/** Counties JSON for crosswalk/derive (normalized when present). */
export function resolveCountiesPathForBuild(): string {
  const normalized = resolveNormalizedCountiesPath();
  if (fs.existsSync(normalized)) {
    return normalized;
  }
  return resolveCountySourcePath();
}
