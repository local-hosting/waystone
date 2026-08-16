/**
 * Platform demographics provider — ACS data from pre-built platform packages only.
 *
 * Uses geokit zip/H3 utilities + in-memory cache populated by Fieldwise
 * (`loadMarketDemographicsFromPlatformLockers` / legacy HTTP). Never calls api.census.gov.
 *
 * Live Census API fetching lives in `../census/` (Node build/ingest only).
 */

import type { Polygon, MultiPolygon } from 'geojson';
import {
  BaseAPIProvider,
  type APICapability,
  type DemographicField,
  type DemographicsOptions,
  type DemographicsResult,
  type MapProviderConfig,
} from '@corio-platforms/geokit/api/types';
import { GeoCache, roundForCacheKey } from '@corio-platforms/geokit';
import {
  estimateTravelRadius,
  findZipsInPolygon,
  getLocalDemographics,
  isDemographicsDataLoaded,
} from '@corio-platforms/geokit/demographics';
import { aggregateDemographics } from '@corio-platforms/geokit';

function getPolygonCacheKey(
  polygon: Polygon | MultiPolygon,
  centerLat: number,
  centerLng: number,
  radiusMeters: number
): string {
  const coords =
    polygon.type === 'Polygon' ? polygon.coordinates[0] : polygon.coordinates[0]?.[0] || [];
  const samplePoints = coords.slice(0, 5);
  const coordHash = samplePoints
    .map((pt) => `${roundForCacheKey(pt[0] ?? 0, 4)},${roundForCacheKey(pt[1] ?? 0, 4)}`)
    .join('|');
  return `poly:${roundForCacheKey(centerLat, 4)},${roundForCacheKey(centerLng, 4)}:${radiusMeters}:${coordHash}`;
}

function localZipToResult(
  zipcode: string,
  preloaded: Record<string, unknown>
): DemographicsResult {
  return {
    ...preloaded,
    zipcode,
    dataSource: 'platform-local',
    year: 2023,
    lastUpdated: new Date().toISOString(),
  } as DemographicsResult;
}

export class PlatformDemographicsProvider extends BaseAPIProvider {
  protected config: MapProviderConfig | null = null;

  private zipCache = new GeoCache<DemographicsResult>({
    maxEntries: 500,
    ttlMs: 60 * 60 * 1000,
    name: 'PlatformZipCache',
  });

  private polygonCache = new GeoCache<DemographicsResult>({
    maxEntries: 100,
    ttlMs: 60 * 60 * 1000,
    name: 'PlatformPolygonCache',
  });

  getName(): string {
    return 'platform-demographics';
  }

  async initialize(config: MapProviderConfig): Promise<void> {
    this.config = config;
  }

  getCapabilities(): APICapability[] {
    return ['demographics'];
  }

  clearCache(): void {
    this.zipCache.clear();
    this.polygonCache.clear();
  }

  getCacheStats(): { zip: ReturnType<GeoCache<DemographicsResult>['getStats']>; polygon: ReturnType<GeoCache<DemographicsResult>['getStats']> } {
    return {
      zip: this.zipCache.getStats(),
      polygon: this.polygonCache.getStats(),
    };
  }

  async fetchZipDemographics(
    zipcode: string,
    _fields?: DemographicField[]
  ): Promise<DemographicsResult | null> {
    const preloaded = getLocalDemographics(zipcode);
    if (preloaded) {
      return localZipToResult(zipcode, preloaded);
    }

    const cacheKey = zipcode;
    const cached = this.zipCache.get(cacheKey);
    if (cached) return cached;

    return null;
  }

  async fetchDemographics(
    options: DemographicsOptions
  ): Promise<DemographicsResult | null> {
    if (options.polygon) {
      return this.fetchPolygonDemographics(options);
    }

    if (options.zipcode) {
      return this.fetchZipDemographics(options.zipcode, options.fields);
    }

    if (options.latitude !== undefined && options.longitude !== undefined) {
      console.warn(
        '[Platform Demographics] Point queries require a ZIP or polygon; load market data first'
      );
      return null;
    }

    console.warn('[Platform Demographics] ZIP code, lat/lng, or polygon required');
    return null;
  }

  private async fetchPolygonDemographics(
    options: DemographicsOptions
  ): Promise<DemographicsResult | null> {
    if (!options.polygon) return null;

    const centerLat = options.latitude;
    const centerLng = options.longitude;
    if (centerLat === undefined || centerLng === undefined) {
      console.warn('[Platform Demographics] Polygon query requires center lat/lng');
      return null;
    }

    if (!isDemographicsDataLoaded()) {
      return null;
    }

    const radiusMeters = options.radiusMiles
      ? options.radiusMiles * 1609.34
      : estimateTravelRadius(30, 'driving');

    const baseCacheKey = getPolygonCacheKey(
      options.polygon,
      centerLat,
      centerLng,
      radiusMeters
    );
    const fieldsKey = (options.fields || []).sort().join(',');
    const cacheKey = fieldsKey ? `${baseCacheKey}:${fieldsKey}` : baseCacheKey;
    const cached = this.polygonCache.get(cacheKey);
    if (cached) return cached;

    const zipcodes = await findZipsInPolygon(centerLat, centerLng, options.polygon, {
      mode: options.travelMode,
      timeMinutes: options.travelTimeMinutes,
    });

    if (zipcodes.length === 0) return null;

    const results: DemographicsResult[] = [];
    for (const zip of zipcodes) {
      const zipCached = this.zipCache.get(zip);
      if (zipCached) {
        results.push(zipCached);
        continue;
      }
      const local = getLocalDemographics(zip);
      if (local) {
        const row = localZipToResult(zip, local);
        this.zipCache.set(zip, row);
        results.push(row);
      }
    }

    if (results.length === 0) return null;

    const aggregated = aggregateDemographics(results);
    if (aggregated) {
      aggregated.dataSource = 'platform-aggregated';
      aggregated.aggregatedZipcodes = results
        .map((r) => r.zipcode)
        .filter(Boolean) as string[];
      this.polygonCache.set(cacheKey, aggregated);
    }

    return aggregated;
  }
}
