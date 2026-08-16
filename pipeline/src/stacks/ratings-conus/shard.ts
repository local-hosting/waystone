import * as fs from 'fs';
import * as path from 'path';
import { enrichmentAdapterPaths } from '../../../adapters/enrichment/paths.js';
import { readEnrichmentRecords } from '../../enrichment/record.js';
import { ensureDir, writeJson } from '../../fs/io.js';
import type { RatingsCatalogV1, RatingsVenuePayloadV1 } from '../../lockers/types/ratings-catalog.js';
import { RATINGS_BUILD } from '../../repo-paths.js';
import { stepLog } from '../../pipeline/log.js';

const DEFAULT_VINTAGE = 'ratings-v1';

export function buildRatingsConus(): void {
  const log = stepLog('shard', 'ratings-conus');
  const records = readEnrichmentRecords(enrichmentAdapterPaths.data);
  const ratingsRecords = records.filter((r) => r.kind === 'ratings' || r.kind === 'reviews');

  const byPlace = new Map<string, RatingsVenuePayloadV1>();
  const vintage = process.env.RATINGS_VINTAGE?.trim() || DEFAULT_VINTAGE;

  for (const record of ratingsRecords) {
    if (record.vendor !== 'google-places' && record.vendor !== 'yelp') continue;
    const placeId = record.key;
    let row = byPlace.get(placeId);
    if (!row) {
      row = { version: 1, placeId, vendor: record.vendor, vintage };
      byPlace.set(placeId, row);
    }
    if (record.kind === 'ratings') row.ratings = record.payload as Record<string, unknown>;
    if (record.kind === 'reviews') row.reviews = record.payload as Record<string, unknown>;
  }

  ensureDir(RATINGS_BUILD);
  const venuesDir = path.join(RATINGS_BUILD, 'venues');
  ensureDir(venuesDir);
  for (const file of fs.existsSync(venuesDir) ? fs.readdirSync(venuesDir) : []) {
    if (file.endsWith('.json')) fs.unlinkSync(path.join(venuesDir, file));
  }

  for (const [placeId, payload] of byPlace) {
    writeJson(path.join(venuesDir, `${placeId}.json`), payload);
  }

  const catalog: RatingsCatalogV1 = {
    packageId: 'ratings-conus',
    version: 1,
    vintage,
    description: 'Venue ratings and reviews from enrichment ingest',
    source: 'enrichment-ingest',
    vendors: ['google-places', 'yelp'],
    venueCount: byPlace.size,
    lockerKeys: { catalog: 'ratings-catalog', venue: 'ratings-{placeId}' },
  };
  writeJson(path.join(RATINGS_BUILD, 'catalog.json'), catalog);
  log.done(`${byPlace.size} venue rating shard(s)`, 'yarn lockers (when publish wired)');
}
