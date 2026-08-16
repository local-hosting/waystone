/** Venue ratings/reviews — catalog + per-venue shards from enrichment ingest. */

export interface RatingsVenuePayloadV1 {
  version: 1;
  placeId: string;
  vendor: 'google-places' | 'yelp';
  ratings?: Record<string, unknown>;
  reviews?: Record<string, unknown>;
  vintage: string;
}

export interface RatingsCatalogV1 {
  packageId: 'ratings-conus';
  version: number;
  vintage: string;
  description: string;
  source: 'enrichment-ingest';
  vendors: Array<'google-places' | 'yelp'>;
  venueCount: number;
  lockerKeys: {
    catalog: string;
    venue: string;
  };
}
