/**
 * Census tract internal-point gazetteer — national centroid file for tract→H3 crosswalk.
 *
 * https://www2.census.gov/geo/docs/maps-data/data/gazetteer/
 */

import * as fs from 'fs';
import * as path from 'path';
import yauzl from 'yauzl';
import { censusAdapterPaths } from '../paths.js';
import { DEFAULT_TIGER_YEAR } from './download.js';
import { ensureDir } from '../../../src/fs/io.js';
import { downloadUrlToFile } from '../../../src/fs/download.js';
import { formatBytes } from '../../../src/pipeline/log.js';
import { printSectionBox, printSuccess } from '../../../src/pipeline/section-box.js';
import { c } from '../../../src/pipeline/terminal-color.js';
import { relFromRoot } from '../../../src/adapters/root.js';

export function tractGazetteerUrl(year: string = DEFAULT_TIGER_YEAR): string {
  return `https://www2.census.gov/geo/docs/maps-data/data/gazetteer/${year}_Gazetteer/${year}_Gaz_tracts_national.zip`;
}

export function tractGazetteerZipName(year: string = DEFAULT_TIGER_YEAR): string {
  return `${year}_Gaz_tracts_national.zip`;
}

function extractGazetteerTxt(zipPath: string, outPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    yauzl.open(zipPath, { lazyEntries: true }, (openErr, zip) => {
      if (openErr || !zip) {
        reject(openErr ?? new Error(`failed to open ${zipPath}`));
        return;
      }

      zip.readEntry();
      zip.on('entry', (entry) => {
        if (!entry.fileName.endsWith('.txt')) {
          zip.readEntry();
          return;
        }

        zip.openReadStream(entry, (streamErr, stream) => {
          if (streamErr || !stream) {
            zip.close();
            reject(streamErr ?? new Error(`failed to read ${entry.fileName}`));
            return;
          }

          ensureDir(path.dirname(outPath));
          const out = fs.createWriteStream(outPath);
          stream.pipe(out);
          out.on('finish', () => {
            zip.close();
            resolve();
          });
          out.on('error', reject);
          stream.on('error', reject);
        });
      });

      zip.on('end', () => {
        reject(new Error(`no .txt entry in ${zipPath}`));
      });
      zip.on('error', reject);
    });
  });
}

export type SyncTractGazetteerOptions = {
  year?: string;
  force?: boolean;
};

export async function syncTractGazetteer(
  options: SyncTractGazetteerOptions = {},
): Promise<{ path: string; bytes: number }> {
  const year = options.year ?? DEFAULT_TIGER_YEAR;
  const url = tractGazetteerUrl(year);
  const zipName = tractGazetteerZipName(year);
  const zipPath = path.join(censusAdapterPaths.tiger, zipName);
  const outPath = censusAdapterPaths.tractGazetteer;

  printSectionBox('Census gazetteer', `download tract centroids (${year})`);
  console.log(`  ${c.dim('url')}     ${url}`);
  console.log(`  ${c.dim('output')}  ${relFromRoot(outPath)}`);

  ensureDir(censusAdapterPaths.tiger);

  if (!options.force && fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
    const bytes = fs.statSync(outPath).size;
    console.log(`  ${c.dim('skip')}  gazetteer already present (${formatBytes(bytes)})`);
    return { path: outPath, bytes };
  }

  await downloadUrlToFile(url, zipPath, { label: zipName });
  await extractGazetteerTxt(zipPath, outPath);
  const bytes = fs.statSync(outPath).size;
  printSuccess(`${relFromRoot(outPath)} (${formatBytes(bytes)})`);
  return { path: outPath, bytes };
}
