/**
 * Normalized enrichment payloads — pipeline ingest → locker shards → geokit load*.
 */

export interface PlaceSearchHit {
  id: string;
  name: string;
  address?: string;
  location: [number, number];
  categories?: string[];
  rating?: number;
  reviewCount?: number;
  priceLevel?: number;
}

export interface BehavioralOptions {
  latitude: number;
  longitude: number;
  placeId?: string;
  address?: string;
  name?: string;
  radiusMiles?: number;
}

export interface BehavioralResult {
  footTraffic?: {
    averageDailyVisits?: number;
    peakDay?: string;
    peakHour?: number;
    visitDuration?: { average?: number; median?: number };
  };
  deviceUsage?: {
    smartphone?: number;
    tablet?: number;
    desktop?: number;
    mobile?: number;
  };
  consumerHabits?: {
    shoppingFrequency?: {
      daily?: number;
      weekly?: number;
      monthly?: number;
      occasional?: number;
    };
    brandAffinity?: Array<{ brand: string; score: number }>;
    interests?: string[];
  };
  popularity?: {
    popularityScore?: number;
    rating?: number;
    reviewCount?: number;
    checkInCount?: number;
  };
  dataSource?: string;
  lastUpdated?: string;
  [key: string]: unknown;
}

export interface ReviewsOptions {
  placeId: string;
  limit?: number;
}

export interface Review {
  rating: number;
  text: string;
  author?: string;
  date?: string;
  source?: string;
  reply?: string;
  [key: string]: unknown;
}

export interface ReviewsResult {
  reviews: Review[];
  averageRating?: number;
  totalReviews?: number;
  priceLevel?: number;
  editorialSummary?: string;
  dataSource?: string;
  lastUpdated?: string;
  [key: string]: unknown;
}

export interface RatingsOptions {
  placeId?: string;
  latitude?: number;
  longitude?: number;
  name?: string;
  address?: string;
}

export interface RatingsResult {
  rating?: number;
  reviewCount?: number;
  priceLevel?: number;
  website?: string;
  dataSource?: string;
  lastUpdated?: string;
}

export type WeatherLocation =
  | { lat: number; lng: number; coordinates?: never; h3?: never }
  | { coordinates: [number, number]; lat?: never; lng?: never; h3?: never };

export type WeatherOptions = WeatherLocation & {
  timestep?: '1m' | '1h' | '1d';
  fields?: string[];
  startTime?: string;
  endTime?: string;
};

export interface WeatherValues {
  temperature?: number;
  temperatureApparent?: number;
  humidity?: number;
  windSpeed?: number;
  windDirection?: number;
  windGust?: number;
  precipitationProbability?: number;
  precipitationIntensity?: number;
  pressureSurfaceLevel?: number;
  uvIndex?: number;
  visibility?: number;
  cloudCover?: number;
  weatherCode?: number;
  [key: string]: unknown;
}

export interface WeatherInterval {
  startTime: string;
  values: WeatherValues;
}

export interface WeatherTimeline {
  timestep: string;
  startTime: string;
  endTime: string;
  intervals: WeatherInterval[];
}

export interface WeatherResult {
  timelines: WeatherTimeline[];
  location: { lat: number; lng: number };
  raw?: unknown;
}

export interface DemographicsOptions {
  polygon?: GeoJSON.Polygon | GeoJSON.MultiPolygon;
  latitude?: number;
  longitude?: number;
  radiusMiles?: number;
  travelMode?: string;
  travelTimeMinutes?: number;
}

export interface DemographicsResult {
  population?: number;
  medianAge?: number;
  medianIncome?: number;
  households?: number;
  dataSource?: string;
  lastUpdated?: string;
  [key: string]: unknown;
}

export type EnrichmentVendorId =
  | 'google-places'
  | 'yelp'
  | 'dewey-safegraph'
  | 'esri-geoenrichment'
  | 'tomorrow-io'
  | 'open-meteo';

export type EnrichmentRecordKind = 'ratings' | 'reviews' | 'behavioral' | 'demographics' | 'weather';

export interface EnrichmentRecordEnvelopeV1 {
  version: 1;
  vendor: EnrichmentVendorId;
  kind: EnrichmentRecordKind;
  key: string;
  fetchedAt: string;
  payload:
    | RatingsResult
    | ReviewsResult
    | BehavioralResult
    | DemographicsResult
    | WeatherResult;
}
