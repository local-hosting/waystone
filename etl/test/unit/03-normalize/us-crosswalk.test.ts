import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { CENSUS_COUNTIES_DIR, US_CROSSWALK_NORMALIZED_DIR } from '../../../src/repo-paths.js';
import {
  resolveCountiesPathForBuild,
  resolveNormalizedCountiesPath,
} from '../../../src/crosswalk/paths.js';

describe('03-normalize us-crosswalk paths', () => {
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
        if (fs.readdirSync(US_CROSSWALK_NORMALIZED_DIR).length === 0) {
          fs.rmdirSync(US_CROSSWALK_NORMALIZED_DIR);
        }
      }
    }
  });

  it('falls back to canonical counties source', () => {
    const canonical = path.join(CENSUS_COUNTIES_DIR, 'all.json');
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
