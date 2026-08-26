/** Pipeline enrichment client — migrated from geokit */
import { roundForCacheKey } from '@geokit/core';
import type { BehavioralOptions, BehavioralResult, DemographicsOptions, DemographicsResult } from '../types.js';

const DEWEY_BASE_URL = 'https://api.deweydata.io/v2';

export class DeweyEnrichmentClient {
  constructor(private readonly apiKey: string) {}

  async fetchBehavioral(options: BehavioralOptions): Promise<BehavioralResult | null> {

    // Build cache key from location

    try {
      let result: BehavioralResult | null = null;

      if (options.placeId) {
        // Direct Placekey lookup
        result = await this.fetchByPlacekey(options.placeId);
      } else if (options.latitude !== undefined && options.longitude !== undefined) {
        // Location-based lookup
        result = await this.fetchByLocation(options.latitude, options.longitude, options.name);
      }

      return result;
    } catch (error) {
      console.warn('[Dewey/SafeGraph] Error fetching behavioral data:', error);
      return null;
    }
  }

  /**
   * Fetch visitor demographics for a POI
   *
   * Returns demographic profile of visitors to a specific location
   * based on SafeGraph's visitor home locations + census data
   */
  async fetchDemographics(options: DemographicsOptions): Promise<DemographicsResult | null> {

    // SafeGraph demographics are POI-based, not polygon-based
    // For polygon queries, recommend using Census or ESRI providers
    if (options.polygon && !options.latitude) {
      console.warn(
        '[Dewey/SafeGraph] Polygon queries not supported. Use Census or ESRI provider for polygon demographics.'
      );
      return null;
    }

    if (options.latitude === undefined || options.longitude === undefined) {
      console.warn('[Dewey/SafeGraph] Requires lat/lng for POI lookup');
      return null;
    }


    try {
      const result = await this.fetchVisitorDemographics(options.latitude, options.longitude);

      return result;
    } catch (error) {
      console.warn('[Dewey/SafeGraph] Error fetching demographics:', error);
      return null;
    }
  }

  /**
   * Fetch patterns by Placekey
   */
  private async fetchByPlacekey(placekey: string): Promise<BehavioralResult | null> {
    const response = await this.makeRequest('/patterns/placekey', {
      placekey,
      include_visitor_home_cbgs: true,
    });

    if (!response || !response.data || response.data.length === 0) {
      return null;
    }

    return this.parsePatterns(response.data[0]);
  }

  /**
   * Fetch patterns by location coordinates
   */
  private async fetchByLocation(
    lat: number,
    lng: number,
    name?: string
  ): Promise<BehavioralResult | null> {
    // First, find POIs near this location
    const searchParams: Record<string, unknown> = {
      latitude: lat,
      longitude: lng,
      radius: 100, // meters
      limit: 5,
    };

    if (name) {
      searchParams.location_name = name;
    }

    const searchResponse = await this.makeRequest('/places/search', searchParams);

    if (!searchResponse || !searchResponse.data || searchResponse.data.length === 0) {
      return null;
    }

    // Get the best matching POI
    const poi = searchResponse.data[0];
    if (!poi.placekey) {
      return null;
    }

    // Fetch patterns for this POI
    return this.fetchByPlacekey(poi.placekey);
  }

  /**
   * Fetch visitor demographics for a location
   */
  private async fetchVisitorDemographics(
    lat: number,
    lng: number
  ): Promise<DemographicsResult | null> {
    // Find POI first
    const searchResponse = await this.makeRequest('/places/search', {
      latitude: lat,
      longitude: lng,
      radius: 100,
      limit: 1,
    });

    if (!searchResponse || !searchResponse.data || searchResponse.data.length === 0) {
      return null;
    }

    const poi = searchResponse.data[0];
    if (!poi.placekey) {
      return null;
    }

    // Fetch visitor home CBGs (census block groups)
    const patternsResponse = await this.makeRequest('/patterns/placekey', {
      placekey: poi.placekey,
      include_visitor_home_cbgs: true,
      include_visitor_demographics: true,
    });

    if (!patternsResponse || !patternsResponse.data || patternsResponse.data.length === 0) {
      return null;
    }

    return this.parseVisitorDemographics(patternsResponse.data[0]);
  }

  /**
   * Parse SafeGraph patterns into BehavioralResult
   */
  private parsePatterns(data: SafeGraphPatterns): BehavioralResult {
    // Parse hourly visits to find peak hour
    let peakHour = 12;
    let peakVisits = 0;
    if (data.visits_by_hour) {
      Object.entries(data.visits_by_hour).forEach(([hour, visits]) => {
        if (typeof visits === 'number' && visits > peakVisits) {
          peakVisits = visits;
          peakHour = parseInt(hour, 10);
        }
      });
    }

    // Parse daily visits to find peak day
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    let peakDay = 'Saturday';
    let peakDayVisits = 0;
    if (data.visits_by_day) {
      Object.entries(data.visits_by_day).forEach(([day, visits]) => {
        if (typeof visits === 'number' && visits > peakDayVisits) {
          peakDayVisits = visits;
          peakDay = dayNames[parseInt(day, 10)] || day;
        }
      });
    }

    // Calculate average daily visits
    const totalVisits = data.raw_visit_counts || data.normalized_visits_by_total_visits || 0;
    const daysInPeriod = 30; // Monthly data
    const averageDailyVisits = Math.round(totalVisits / daysInPeriod);

    return {
      footTraffic: {
        averageDailyVisits,
        peakDay,
        peakHour,
        visitDuration: {
          median: data.median_dwell,
          average: data.median_dwell, // SafeGraph provides median
        },
      },
      popularity: {
        popularityScore: data.popularity_by_day
          ? Math.round(
              Object.values(data.popularity_by_day).reduce(
                (sum: number, v) => sum + (typeof v === 'number' ? v : 0),
                0
              ) / 7
            )
          : undefined,
      },
      dataSource: 'Dewey/SafeGraph',
      lastUpdated: data.date_range_end || new Date().toISOString(),
    };
  }

  /**
   * Parse visitor demographics from SafeGraph patterns
   */
  private parseVisitorDemographics(data: SafeGraphPatterns): DemographicsResult {
    // SafeGraph provides visitor home CBGs, which we can use to infer demographics
    // The actual demographic values come from Census data joined with visitor origins

    const result: DemographicsResult = {
      dataSource: 'Dewey/SafeGraph (Visitor Profile)',
      lastUpdated: data.date_range_end || new Date().toISOString(),
    };

    // If visitor demographics are included
    if (data.visitor_demographics) {
      const vd = data.visitor_demographics;
      result.medianHouseholdIncome = vd.median_household_income;
      result.totalPopulation = vd.total_visitors;

      // Age distribution
      if (vd.age_distribution) {
        const ages = vd.age_distribution;
        const generations = [
          { name: 'Gen Z', pct: (ages['18-24'] || 0) + (ages['25-34'] || 0) * 0.5 },
          { name: 'Millennials', pct: (ages['25-34'] || 0) * 0.5 + (ages['35-44'] || 0) },
          { name: 'Gen X', pct: (ages['45-54'] || 0) + (ages['55-64'] || 0) * 0.5 },
          { name: 'Boomers', pct: (ages['55-64'] || 0) * 0.5 + (ages['65+'] || 0) },
        ].sort((a, b) => b.pct - a.pct);

        result.topGeneration = generations[0]?.name;
        result.topGenerationPct = Math.round(generations[0]?.pct || 0);
        result.secondGeneration = generations[1]?.name;
        result.secondGenerationPct = Math.round(generations[1]?.pct || 0);
      }
    }

    return result;
  }

  /**
   * Make authenticated request to Dewey API
   */
  private async makeRequest(
    endpoint: string,
    params: Record<string, unknown>
  ): Promise<SafeGraphAPIResponse | null> {
    const url = new URL(`${DEWEY_BASE_URL}${endpoint}`);

    // Add params as query string for GET requests
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.append(key, String(value));
      }
    });

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Invalid Dewey API key');
      }
      if (response.status === 404) {
        return null; // No data for this location
      }
      throw new Error(`Dewey API error: ${response.status} ${response.statusText}`);
    }

    try {
      const text = await response.text();
      if (!text || text.trim().length === 0) {
        return null;
      }
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  /**
   * Build cache key for behavioral data
   */
  private buildBehavioralCacheKey(options: BehavioralOptions): string {
    if (options.placeId) {
      return `dewey:behavioral:${options.placeId}`;
    }
    const lat = roundForCacheKey(options.latitude, 5);
    const lng = roundForCacheKey(options.longitude, 5);
    const name = options.name?.toLowerCase().replace(/\s+/g, '-') || 'unknown';
    return `dewey:behavioral:${lat},${lng}:${name}`;
  }

  /**
   * Build cache key for demographics data
   */
  private buildDemographicsCacheKey(options: DemographicsOptions): string {
    if (options.latitude !== undefined && options.longitude !== undefined) {
      const lat = roundForCacheKey(options.latitude, 5);
      const lng = roundForCacheKey(options.longitude, 5);
      return `dewey:demo:${lat},${lng}`;
    }
    return `dewey:demo:${Date.now()}`;
  }
}

// ============================================================================
// Types
// ============================================================================


interface SafeGraphPatterns {
  placekey?: string;
  location_name?: string;
  raw_visit_counts?: number;
  normalized_visits_by_total_visits?: number;
  median_dwell?: number;
  visits_by_hour?: Record<string, number>;
  visits_by_day?: Record<string, number>;
  popularity_by_day?: Record<string, number>;
  date_range_start?: string;
  date_range_end?: string;
  visitor_home_cbgs?: Record<string, number>;
  visitor_demographics?: {
    median_household_income?: number;
    total_visitors?: number;
    age_distribution?: Record<string, number>;
    income_distribution?: Record<string, number>;
  };
}

interface SafeGraphAPIResponse {
  data?: SafeGraphPatterns[];
}


export function createDeweyEnrichmentClient(apiKey: string): DeweyEnrichmentClient {
  return new DeweyEnrichmentClient(apiKey);
}
