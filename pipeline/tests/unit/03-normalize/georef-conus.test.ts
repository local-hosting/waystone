import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { GEOREF_COUNTIES_DIR, GEOREF_NORMALIZED_DIR } from '../../../host/repo-paths.js';
import {
  resolveCountiesPathForBuild,
  resolveNormalizedCountiesPath,
} from '../../../host/georef/paths.js';

describe('03-normalize georef-conus paths', () => {
  it('prefers normalized counties when present', () => {
    const normalized = resolveNormalizedCountiesPath();
    const hadNormalized = fs.existsSync(normalized);

    try {
      if (!hadNormalized) {
        fs.mkdirSync(path.dirname(normalized), { recursive: true });
        fs.writeFileSync(normalized, '{"type":"FeatureCollection","features":[]}');
      }
      expect(resolveCountiesPathForBuild()).toBe(normalized);
    } finally {
      if (!hadNormalized && fs.existsSync(normalized)) {
        fs.unlinkSync(normalized);
        const parent = path.dirname(normalized);
        if (fs.readdirSync(parent).length === 0) fs.rmdirSync(parent);
        if (fs.readdirSync(GEOREF_NORMALIZED_DIR).length === 0) {
          fs.rmdirSync(GEOREF_NORMALIZED_DIR);
        }
      }
    }
  });

  it('falls back to canonical counties source', () => {
    const canonical = path.join(GEOREF_COUNTIES_DIR, 'all.json');
    const normalized = resolveNormalizedCountiesPath();
    const hadNormalized = fs.existsSync(normalized);

    if (hadNormalized) {
      const backup = `${normalized}.bak`;
      fs.renameSync(normalized, backup);
      try {
        expect(resolveCountiesPathForBuild()).toBe(canonical);
      } finally {
        fs.renameSync(backup, normalized);
      }
    } else {
      expect(resolveCountiesPathForBuild()).toBe(canonical);
    }
  });
});
