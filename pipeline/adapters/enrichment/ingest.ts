/**
 * Fetch vendor enrichment payloads into adapters/enrichment/data/{vendor}/{kind}/{key}.json
 *
 * Examples:
 *   yarn ingest enrichment --fetch -- --google-ratings --place-id ChIJ...
 *   yarn ingest enrichment --fetch -- --yelp-reviews --place-id some-yelp-id
 *   yarn ingest enrichment --fetch -- --dewey-behavioral --lat 38.25 --lng -85.76
 *   yarn ingest enrichment --fetch -- --esri-demographics --lat 38.25 --lng -85.76
 *   yarn ingest enrichment --fetch -- --weather-tomorrow --lat 38.25 --lng -85.76
 *   yarn ingest enrichment --fetch -- --weather-open-meteo --lat 38.25 --lng -85.76
 *   yarn ingest enrichment --fetch -- --manifest ./venues-ratings.json
 */
import * as fs from 'fs';
import type { IngestContext } from '../../src/types/ingest-adapter.js';
import { passthroughFlags } from '../../src/ingest/passthrough.js';
import { stepLog } from '../../src/pipeline/log.js';
import {
  createDeweyEnrichmentClient,
  createEsriEnrichmentClient,
  createGooglePlacesEnrichmentClient,
  createOpenMeteoEnrichmentClient,
  createTomorrowIoEnrichmentClient,
  createYelpEnrichmentClient,
  resolveDeweyApiKey,
  resolveEsriApiKey,
  resolveGooglePlacesApiKey,
  resolveTomorrowIoApiKey,
  resolveYelpApiKey,
  writeEnrichmentRecord,
} from '../../src/enrichment/index.js';
import { enrichmentAdapterPaths } from './paths.js';

type ManifestRow = {
  vendor: 'google-places' | 'yelp';
  kind: 'ratings' | 'reviews';
  placeId: string;
};

function parseArgs(passthrough: string[] = []): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < passthrough.length; i++) {
    const arg = passthrough[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = passthrough[i + 1];
      if (next && !next.startsWith('--')) {
        out[key] = next;
        i++;
      } else {
        out[key] = true;
      }
    }
  }
  return out;
}

async function fetchGoogle(args: Record<string, string | boolean>, dataRoot: string): Promise<number> {
  const apiKey = resolveGooglePlacesApiKey();
  if (!apiKey) throw new Error('GOOGLE_PLACES_API_KEY or GOOGLE_API_KEY required');
  const client = createGooglePlacesEnrichmentClient(apiKey);
  const placeId = String(args['place-id'] ?? '');
  if (!placeId) throw new Error('--place-id required for Google enrichment');

  let count = 0;
  if (args['google-ratings']) {
    const payload = await client.fetchRatings({ placeId });
    if (payload) {
      writeEnrichmentRecord(dataRoot, { vendor: 'google-places', kind: 'ratings', key: placeId, payload });
      count++;
    }
  }
  if (args['google-reviews']) {
    const payload = await client.fetchReviews({ placeId, limit: Number(args.limit ?? 10) });
    if (payload) {
      writeEnrichmentRecord(dataRoot, { vendor: 'google-places', kind: 'reviews', key: placeId, payload });
      count++;
    }
  }
  return count;
}

async function fetchYelp(args: Record<string, string | boolean>, dataRoot: string): Promise<number> {
  const apiKey = resolveYelpApiKey();
  if (!apiKey) throw new Error('YELP_API_KEY required');
  const client = createYelpEnrichmentClient(apiKey);
  const placeId = String(args['place-id'] ?? '');
  if (!placeId) throw new Error('--place-id required for Yelp enrichment');

  let count = 0;
  if (args['yelp-ratings']) {
    const payload = await client.fetchRatings({ placeId });
    if (payload) {
      writeEnrichmentRecord(dataRoot, { vendor: 'yelp', kind: 'ratings', key: placeId, payload });
      count++;
    }
  }
  if (args['yelp-reviews']) {
    const payload = await client.fetchReviews({ placeId, limit: Number(args.limit ?? 3) });
    if (payload) {
      writeEnrichmentRecord(dataRoot, { vendor: 'yelp', kind: 'reviews', key: placeId, payload });
      count++;
    }
  }
  return count;
}

async function fetchDewey(args: Record<string, string | boolean>, dataRoot: string): Promise<number> {
  const apiKey = resolveDeweyApiKey();
  if (!apiKey) throw new Error('DEWEY_API_KEY or SAFEGRAPH_API_KEY required');
  const client = createDeweyEnrichmentClient(apiKey);
  const lat = Number(args.lat);
  const lng = Number(args.lng);
  const placeId = args['place-id'] ? String(args['place-id']) : undefined;
  const key = placeId ?? `${lat},${lng}`;

  const payload = await client.fetchBehavioral({
    latitude: lat,
    longitude: lng,
    placeId,
    name: args.name ? String(args.name) : undefined,
  });
  if (!payload) return 0;
  writeEnrichmentRecord(dataRoot, { vendor: 'dewey-safegraph', kind: 'behavioral', key, payload });
  return 1;
}

async function fetchEsri(args: Record<string, string | boolean>, dataRoot: string): Promise<number> {
  const apiKey = resolveEsriApiKey();
  if (!apiKey) throw new Error('ESRI_API_KEY or ARCGIS_API_KEY required');
  const client = createEsriEnrichmentClient(apiKey);
  const lat = Number(args.lat);
  const lng = Number(args.lng);
  const key = `${lat},${lng}`;

  const payload = await client.fetchDemographics({
    latitude: lat,
    longitude: lng,
    radiusMiles: args['radius-miles'] ? Number(args['radius-miles']) : 1,
  });
  if (!payload) return 0;
  writeEnrichmentRecord(dataRoot, { vendor: 'esri-geoenrichment', kind: 'demographics', key, payload });
  return 1;
}

async function fetchTomorrow(args: Record<string, string | boolean>, dataRoot: string): Promise<number> {
  const apiKey = resolveTomorrowIoApiKey();
  if (!apiKey) throw new Error('TOMORROW_IO_API_KEY required');
  const client = createTomorrowIoEnrichmentClient(apiKey);
  const lat = Number(args.lat);
  const lng = Number(args.lng);
  const key = `${lat},${lng}`;

  const payload = await client.fetchWeather({ lat, lng });
  if (!payload) return 0;
  writeEnrichmentRecord(dataRoot, { vendor: 'tomorrow-io', kind: 'weather', key, payload });
  return 1;
}

async function fetchOpenMeteo(args: Record<string, string | boolean>, dataRoot: string): Promise<number> {
  const client = createOpenMeteoEnrichmentClient();
  const lat = Number(args.lat);
  const lng = Number(args.lng);
  const key = `${lat},${lng}`;

  const payload = await client.fetchWeather({ lat, lng });
  if (!payload) return 0;
  writeEnrichmentRecord(dataRoot, { vendor: 'open-meteo', kind: 'weather', key, payload });
  return 1;
}

async function fetchManifest(manifestPath: string, dataRoot: string): Promise<number> {
  const rows = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ManifestRow[];
  let count = 0;
  for (const row of rows) {
    if (row.vendor === 'google-places') {
      count += await fetchGoogle(
        {
          'place-id': row.placeId,
          'google-ratings': row.kind === 'ratings',
          'google-reviews': row.kind === 'reviews',
        },
        dataRoot
      );
    } else if (row.vendor === 'yelp') {
      count += await fetchYelp(
        {
          'place-id': row.placeId,
          'yelp-ratings': row.kind === 'ratings',
          'yelp-reviews': row.kind === 'reviews',
        },
        dataRoot
      );
    }
  }
  return count;
}

export async function ingestEnrichment(ctx: IngestContext = {}): Promise<void> {
  const log = stepLog(ctx.phase ?? 'ingest', 'enrichment', {
    purpose: 'Vendor enrichment (ratings, reviews, behavioral, demographics, weather) → adapter data/',
  });

  const dataRoot = enrichmentAdapterPaths.data;
  fs.mkdirSync(dataRoot, { recursive: true });

  if (!ctx.fetch) {
    const vendors = fs.existsSync(dataRoot)
      ? fs.readdirSync(dataRoot, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
      : [];
    log.line(`enrichment data verified (${vendors.length} vendor dirs)`);
    log.done('enrichment inputs verified', 'yarn ingest enrichment --fetch -- --google-ratings --place-id …');
    return;
  }

  const args = parseArgs(ctx.passthrough ?? []);
  let written = 0;

  if (args.manifest) {
    written += await fetchManifest(String(args.manifest), dataRoot);
  }
  if (args['google-ratings'] || args['google-reviews']) {
    written += await fetchGoogle(args, dataRoot);
  }
  if (args['yelp-ratings'] || args['yelp-reviews']) {
    written += await fetchYelp(args, dataRoot);
  }
  if (args['dewey-behavioral']) {
    written += await fetchDewey(args, dataRoot);
  }
  if (args['esri-demographics']) {
    written += await fetchEsri(args, dataRoot);
  }
  if (args['weather-tomorrow']) {
    written += await fetchTomorrow(args, dataRoot);
  }
  if (args['weather-open-meteo']) {
    written += await fetchOpenMeteo(args, dataRoot);
  }

  if (written === 0 && !args.manifest) {
    throw new Error(
      'enrichment fetch: pass a vendor flag (--google-ratings, --yelp-reviews, --dewey-behavioral, --esri-demographics, --weather-tomorrow, --weather-open-meteo) or --manifest'
    );
  }

  log.done(`wrote ${written} enrichment record(s)`, 'yarn build ratings-conus (when stack is enabled)');
}
