/** Pipeline enrichment client — migrated from geokit */
import type { Polygon, MultiPolygon, Position } from 'geojson';
import type { DemographicsOptions, DemographicsResult } from '../types.js';

const GEOENRICH_BASE_URL =
  'https://geoenrich.arcgis.com/arcgis/rest/services/World/geoenrichmentserver/GeoEnrichment/Enrich';

const ANALYSIS_VARIABLES = [
  'KeyUSFacts.TOTPOP',
  'KeyUSFacts.TOTHH',
  'KeyUSFacts.MEDHINC',
  'Age.MEDAGE',
];

export class EsriEnrichmentClient {
  constructor(private readonly apiKey: string) {}

  async fetchDemographics(options: DemographicsOptions): Promise<DemographicsResult | null> {

    // Build cache key

    try {
      let studyArea: ESRIStudyArea;

      if (options.polygon) {
        // Direct polygon query
        studyArea = this.polygonToStudyArea(options.polygon);
      } else if (options.latitude !== undefined && options.longitude !== undefined) {
        // Point query with buffer
        const radiusMiles = options.radiusMiles || 1;
        studyArea = this.pointToStudyArea(options.latitude, options.longitude, radiusMiles);
      } else {
        console.warn('[ESRI GeoEnrichment] Requires polygon or lat/lng');
        return null;
      }

      const result = await this.enrichStudyArea(studyArea);
      if (result) {
      }
      return result;
    } catch (error) {
      console.warn('[ESRI GeoEnrichment] Error:', error);
      return null;
    }
  }

  /**
   * Build cache key from options
   */
  private buildCacheKey(options: DemographicsOptions): string {
    if (options.travelMode && options.travelTimeMinutes && options.latitude) {
      // Isochrone-based cache key
      const lat = roundForCacheKey(options.latitude, 4);
      const lng = roundForCacheKey(options.longitude!, 4);
      return `esri:iso:${lat},${lng}:${options.travelMode}:${options.travelTimeMinutes}`;
    }

    if (options.polygon) {
      // Polygon bounds-based cache key
      const bbox = this.getPolygonBbox(options.polygon);
      return `esri:poly:${bbox.join(',')}`;
    }

    if (options.latitude !== undefined && options.longitude !== undefined) {
      const lat = roundForCacheKey(options.latitude, 4);
      const lng = roundForCacheKey(options.longitude, 4);
      const radius = options.radiusMiles || 1;
      return `esri:pt:${lat},${lng}:${radius}`;
    }

    return `esri:${Date.now()}`;
  }

  /**
   * Convert GeoJSON polygon to ESRI study area format
   */
  private polygonToStudyArea(polygon: Polygon | MultiPolygon): ESRIStudyArea {
    let rings: number[][][];

    if (polygon.type === 'Polygon') {
      rings = polygon.coordinates as number[][][];
    } else {
      // MultiPolygon - use first polygon
      rings = polygon.coordinates[0] as number[][][];
    }

    return {
      geometry: {
        rings,
        spatialReference: { wkid: 4326 },
      },
      attributes: {
        id: 'StudyArea1',
        name: 'Study Area',
      },
    };
  }

  /**
   * Create study area from point with buffer
   */
  private pointToStudyArea(lat: number, lng: number, radiusMiles: number): ESRIStudyArea {
    // Create circular buffer using drive time equivalent
    // ESRI supports "NetworkServiceArea" but simple rings work too
    const radiusMeters = radiusMiles * 1609.34;
    const numPoints = 32;
    const ring: number[][] = [];

    for (let i = 0; i <= numPoints; i++) {
      const angle = (i / numPoints) * 2 * Math.PI;
      const dx = radiusMeters * Math.cos(angle);
      const dy = radiusMeters * Math.sin(angle);
      // Approximate conversion to degrees (varies by latitude)
      const latOffset = dy / 111320;
      const lngOffset = dx / (111320 * Math.cos((lat * Math.PI) / 180));
      ring.push([lng + lngOffset, lat + latOffset]);
    }

    return {
      geometry: {
        rings: [ring],
        spatialReference: { wkid: 4326 },
      },
      attributes: {
        id: 'PointBuffer1',
        name: `${radiusMiles} mile buffer`,
      },
    };
  }

  /**
   * Call ESRI Enrich endpoint
   */
  private async enrichStudyArea(studyArea: ESRIStudyArea): Promise<DemographicsResult | null> {
    const params = new URLSearchParams({
      f: 'json',
      token: this.apiKey!,
      studyAreas: JSON.stringify([studyArea]),
      studyAreasOptions: JSON.stringify({
        areaType: 'RingBuffer',
        bufferUnits: 'esriMiles',
        bufferRadii: [0], // Use geometry as-is
      }),
      useData: JSON.stringify({
        sourceCountry: 'US',
        hierarchy: 'esri2025',
      }),
      analysisVariables: JSON.stringify(ANALYSIS_VARIABLES),
      returnGeometry: 'false',
    });

    const response = await fetch(`${GEOENRICH_BASE_URL}?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`ESRI API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Check for API-level errors
    if (data.error) {
      throw new Error(`ESRI API error: ${data.error.message || JSON.stringify(data.error)}`);
    }

    // Parse results
    if (
      !data.results ||
      !data.results[0] ||
      !data.results[0].value ||
      !data.results[0].value.FeatureSet ||
      !data.results[0].value.FeatureSet[0] ||
      !data.results[0].value.FeatureSet[0].features ||
      data.results[0].value.FeatureSet[0].features.length === 0
    ) {
      return null;
    }

    const attrs = data.results[0].value.FeatureSet[0].features[0].attributes;
    return this.parseAttributes(attrs);
  }

  /**
   * Parse ESRI attributes into DemographicsResult
   */
  private parseAttributes(attrs: Record<string, number>): DemographicsResult {
    // Calculate generations from age groups
    const genZ = this.sumAgeGroups(attrs, [10, 15, 20, 25]); // ~10-29
    const millennials = this.sumAgeGroups(attrs, [30, 35, 40]); // ~30-44
    const genX = this.sumAgeGroups(attrs, [45, 50, 55]); // ~45-59
    const boomers = this.sumAgeGroups(attrs, [60, 65, 70, 75]); // ~60-79
    const silent = this.sumAgeGroups(attrs, [80, 85]); // 80+

    const totalPop = attrs.TOTPOP || 0;
    const generations = [
      { name: 'Gen Z', pop: genZ },
      { name: 'Millennials', pop: millennials },
      { name: 'Gen X', pop: genX },
      { name: 'Boomers', pop: boomers },
      { name: 'Silent', pop: silent },
    ].sort((a, b) => b.pop - a.pop);

    // Calculate owner/renter percentages
    const ownerUnits = attrs.OWNER || 0;
    const renterUnits = attrs.RENTER || 0;
    const totalUnits = ownerUnits + renterUnits;

    let ownerOccupiedPct: number | undefined;
    let renterOccupiedPct: number | undefined;
    if (totalUnits > 0) {
      ownerOccupiedPct = Math.round((ownerUnits / totalUnits) * 100);
      renterOccupiedPct = Math.round((renterUnits / totalUnits) * 100);
    }

    return {
      totalPopulation: attrs.TOTPOP,
      medianHouseholdIncome: attrs.MEDHINC,
      medianHomeValue: attrs.MEDVAL,
      medianAge: attrs.MEDAGE,
      averageHouseholdSize: attrs.AVGHHSZ,
      ownerOccupiedPct,
      renterOccupiedPct,
      topGeneration: generations[0]?.name,
      topGenerationPct:
        totalPop > 0 ? Math.round((generations[0]?.pop / totalPop) * 100) : undefined,
      secondGeneration: generations[1]?.name,
      secondGenerationPct:
        totalPop > 0 ? Math.round((generations[1]?.pop / totalPop) * 100) : undefined,
      dataSource: 'ESRI GeoEnrichment',
      year: 2025,
      lastUpdated: new Date().toISOString(),
    };
  }

  /**
   * Sum age groups from ESRI attributes
   */
  private sumAgeGroups(attrs: Record<string, number>, ageKeys: number[]): number {
    return ageKeys.reduce((sum, age) => {
      const key = `POP${age}`;
      return sum + (attrs[key] || 0);
    }, 0);
  }

  /**
   * Get bounding box of polygon for cache key
   */
  private getPolygonBbox(polygon: Polygon | MultiPolygon): [string, string, string, string] {
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;

    const processRing = (ring: Position[]) => {
      for (const [lng, lat] of ring) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    };

    if (polygon.type === 'Polygon') {
      polygon.coordinates.forEach(processRing);
    } else {
      polygon.coordinates.forEach((poly) => poly.forEach(processRing));
    }

    return [
      roundForCacheKey(minLng, 4),
      roundForCacheKey(minLat, 4),
      roundForCacheKey(maxLng, 4),
      roundForCacheKey(maxLat, 4),
    ];
  }
}

// ============================================================================

function roundForCacheKey(n: number, precision = 4): string {
  return n.toFixed(precision);
}

interface ESRIStudyArea {
  geometry: {
    rings: number[][][];
    spatialReference: { wkid: number };
  };
  attributes: {
    id: string;
    name: string;
  };
}


export function createEsriEnrichmentClient(apiKey: string): EsriEnrichmentClient {
  return new EsriEnrichmentClient(apiKey);
}
