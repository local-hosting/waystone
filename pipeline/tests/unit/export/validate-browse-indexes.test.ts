import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  assertGlobeCdnBrowseIndexesExist,
  GLOBE_CDN_REQUIRED_BROWSE_INDEXES,
} from '../../../host/export/validate-browse-indexes.js';

describe('globe cdn browse index gate', () => {
  it('lists required catalog indexes', () => {
    expect(GLOBE_CDN_REQUIRED_BROWSE_INDEXES).toContain('/us/county/index.json');
    expect(GLOBE_CDN_REQUIRED_BROWSE_INDEXES).toContain('/us/state/index.json');
    expect(GLOBE_CDN_REQUIRED_BROWSE_INDEXES).toContain('/us/zip/index.json');
  });

  it('throws when a required browse index is missing', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'browse-gate-'));
    fs.mkdirSync(path.join(tmp, 'us'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'index.json'), '{}');
    fs.writeFileSync(path.join(tmp, 'us/index.json'), '{}');

    expect(() => assertGlobeCdnBrowseIndexesExist(tmp)).toThrow(/missing indexes/);
  });
});
