import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { exportZipStateIndex } from '../../../layers/zip/export-zip-state-index.js';

describe('exportZipStateIndex', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('writes zip-state.json from ZCTA features', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'waystone-zip-state-'));
    tmpDirs.push(root);
    const zctaSrc = path.join(root, 'zcta.json');
    fs.writeFileSync(
      zctaSrc,
      JSON.stringify({
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-86.8, 33.4],
                  [-86.7, 33.4],
                  [-86.7, 33.5],
                  [-86.8, 33.5],
                  [-86.8, 33.4],
                ],
              ],
            },
            properties: { zip: '35203' },
          },
        ],
      }),
      'utf8'
    );

    const destRoot = path.join(root, 'publish');
    const result = exportZipStateIndex({ destRoot, zctaSrc });
    expect(result.zipCount).toBe(1);
    expect(fs.existsSync(result.destFile)).toBe(true);
    const map = JSON.parse(fs.readFileSync(result.destFile, 'utf8')) as Record<string, string>;
    expect(map['35203']).toBe('al');
  });
});
