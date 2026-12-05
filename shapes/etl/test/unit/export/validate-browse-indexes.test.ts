import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  assertShapesCdnBrowseIndexesExist,
  WAYSTONE_SHAPES_REQUIRED_BROWSE_INDEXES,
} from '../../../core/deploy/validate-browse-indexes.js';

describe('globe dist browse index gate', () => {
  it('lists required catalog indexes', () => {
    expect(WAYSTONE_SHAPES_REQUIRED_BROWSE_INDEXES).toContain('/country/us/county/index.json');
    expect(WAYSTONE_SHAPES_REQUIRED_BROWSE_INDEXES).toContain('/country/us/state/index.json');
    expect(WAYSTONE_SHAPES_REQUIRED_BROWSE_INDEXES).toContain('/country/us/zip/index.json');
  });

  it('throws when a required browse index is missing', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'browse-gate-'));
    fs.mkdirSync(path.join(tmp, 'country/us'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'index.json'), '{}');
    fs.writeFileSync(path.join(tmp, 'country/us/index.json'), '{}');

    expect(() => assertShapesCdnBrowseIndexesExist(tmp)).toThrow(/missing indexes/);
  });
});
