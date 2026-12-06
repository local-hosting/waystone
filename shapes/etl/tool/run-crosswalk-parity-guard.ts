import * as fs from 'fs';
import * as path from 'path';
import { readJson } from '../src/fs/io.js';
import {
  crosswalkParityGuardFailed,
  formatCrosswalkParityReport,
  runCrosswalkParityGuard,
} from '../core/crosswalk/crosswalk-parity-guard.js';
import { resolveWaystonePackageRoot } from '../src/lib/waystone-install-paths.js';
import { shapesCompilePath } from '../src/pipeline/workspace/data-home.js';

const usCrosswalkBuild =
  process.env.US_CROSSWALK_BUILD?.trim() || shapesCompilePath('us-crosswalk');
const h3IndexBuild =
  process.env.H3_INDEX_BUILD?.trim() || shapesCompilePath('h3-index');
const crosswalksDir = path.join(usCrosswalkBuild, 'crosswalks');
const waystoneGenerated = path.join(resolveWaystonePackageRoot('@local-hosting/waystone/crosswalk'), 'generated', 'us');

function readOptionalJson<T>(filePath: string): T | undefined {
  try {
    return readJson<T>(filePath);
  } catch {
    return undefined;
  }
}

async function loadGeohashTables(): Promise<{
  geohashToDma: Record<string, string>;
  geohashP8ToZips: Record<string, string[]>;
  zipToH3: Record<string, string>;
}> {
  const indexPath = path.join(waystoneGenerated, 'index.ts');
  if (!fs.existsSync(indexPath)) {
    return { geohashToDma: {}, geohashP8ToZips: {}, zipToH3: {} };
  }
  const mod = await import(indexPath);
  return {
    geohashToDma: (mod.GEOHASH_TO_DMA ?? {}) as Record<string, string>,
    geohashP8ToZips: (mod.GEOHASH_P8_TO_ZIPS ?? {}) as Record<string, string[]>,
    zipToH3: (mod.ZIP_TO_H3_R5 ?? {}) as Record<string, string>,
  };
}

async function main(): Promise<void> {
  const sampleSize = Number(process.env.CROSSWALK_PARITY_H3_SAMPLE ?? '0');
  const geohashTables = await loadGeohashTables();

  const report = runCrosswalkParityGuard({
    tables: {
      h3R5ToZips: readJson(path.join(h3IndexBuild, 'crosswalks/h3-r5-to-zips.json')),
      h3ToDma: readJson(path.join(crosswalksDir, 'h3-to-dma.json')),
      countyToDma:
        readOptionalJson(path.join(crosswalksDir, 'county-to-dma.json')) ?? {},
      dmaToCounties:
        readOptionalJson(path.join(crosswalksDir, 'dma-to-counties.json')) ?? {},
      ...geohashTables,
    },
    countiesPath: path.join(usCrosswalkBuild, 'shapes/counties/all.json'),
    h3SampleSize: sampleSize,
    maxSamples: 50,
  });

  console.log(formatCrosswalkParityReport(report));
  if (crosswalkParityGuardFailed(report)) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
