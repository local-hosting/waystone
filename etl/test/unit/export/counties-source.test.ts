import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { resolveShapesCdnCountiesSrc } from '../../../layers/county/counties-source.js';

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data)}\n`, 'utf8');
}

describe('globe dist counties source', () => {
  it('prefers compiled crosswalk shapes', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-counties-'));
    const usCrosswalkBuild = path.join(tmp, 'crosswalk-build');
    const compiled = path.join(usCrosswalkBuild, 'shapes/counties/all.json');
    const ingest = path.join(tmp, 'ingest/counties/all.json');

    writeJson(compiled, { type: 'FeatureCollection', features: [{ id: 'compiled' }] });
    writeJson(ingest, { type: 'FeatureCollection', features: [{ id: 'ingest' }] });

    expect(resolveShapesCdnCountiesSrc(usCrosswalkBuild)).toBe(compiled);
  });

  it.skipIf(!fs.existsSync(censusAdapterPaths.countiesAll))(
    'falls back to census data counties when compile output is missing',
    () => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-counties-'));
      const usCrosswalkBuild = path.join(tmp, 'empty-crosswalk');
      const ingest = censusAdapterPaths.countiesAll;

      expect(fs.existsSync(ingest)).toBe(true);
      expect(resolveShapesCdnCountiesSrc(usCrosswalkBuild)).toBe(ingest);
    },
  );
});
