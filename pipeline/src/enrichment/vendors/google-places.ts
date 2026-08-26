/**
 * Google Places enrichment — ratings and reviews for pipeline ingest.
 */
import type { RatingsOptions, RatingsResult, ReviewsOptions, ReviewsResult, Review } from '../types.js';
import { requireAPIKey, assertResponseOk, retryOn429 } from '../http.js';

const PROVIDER = 'Google Places';

export class GooglePlacesEnrichmentClient {
  constructor(private readonly apiKey: string) {}

  async fetchRatings(options: RatingsOptions): Promise<RatingsResult | null> {
    requireAPIKey(this.apiKey, PROVIDER);
    const placeId = options.placeId;
    if (!placeId) return null;

    const url = 'https://maps.googleapis.com/maps/api/place/details/json';
    const params = new URLSearchParams({
      place_id: placeId,
      fields: 'rating,user_ratings_total,price_level,website',
      key: this.apiKey,
    });

    const response = await retryOn429(() => fetch(`${url}?${params}`), { providerName: PROVIDER });
    await assertResponseOk(response, PROVIDER);
    const data = await response.json();
    if (data.status !== 'OK' || !data.result) {
      throw new Error(`Google Places API error: ${data.status}`);
    }

    const result = data.result;
    const website =
      typeof result.website === 'string' && result.website.startsWith('http')
        ? result.website
        : undefined;

    return {
      rating: result.rating,
      reviewCount: result.user_ratings_total,
      priceLevel: result.price_level,
      website,
      dataSource: 'google-places',
      lastUpdated: new Date().toISOString(),
    };
  }

  async fetchReviews(options: ReviewsOptions): Promise<ReviewsResult | null> {
    requireAPIKey(this.apiKey, PROVIDER);
    if (!options.placeId) {
      throw new Error('Google Places: placeId is required for reviews.');
    }

    const limit = options.limit ?? 10;
    const url = 'https://maps.googleapis.com/maps/api/place/details/json';
    const params = new URLSearchParams({
      place_id: options.placeId,
      fields: 'reviews,rating,user_ratings_total,price_level,editorial_summary',
      language: 'en',
      key: this.apiKey,
    });

    const response = await retryOn429(() => fetch(`${url}?${params}`), { providerName: PROVIDER });
    await assertResponseOk(response, PROVIDER);
    const data = await response.json();
    if (data.status !== 'OK' || !data.result) return null;

    const result = data.result;
    const reviews = (result.reviews ?? [])
      .filter((r: { text?: string; rating?: number }) => r.text && r.rating !== undefined)
      .slice(0, limit)
      .map(
        (r: { text: string; rating: number; author_name?: string; time?: number; relative_time_description?: string }): Review => ({
          rating: r.rating,
          text: r.text,
          author: r.author_name,
          date: r.time ? new Date(r.time * 1000).toISOString() : r.relative_time_description,
          source: 'Google Places',
        })
      );

    const editorial = result.editorial_summary;
    return {
      reviews,
      averageRating: result.rating,
      totalReviews: result.user_ratings_total,
      priceLevel: result.price_level,
      editorialSummary:
        typeof editorial === 'string'
          ? editorial
          : editorial?.overview ?? editorial?.description,
      dataSource: 'google-places',
      lastUpdated: new Date().toISOString(),
    };
  }
}

export function createGooglePlacesEnrichmentClient(apiKey: string): GooglePlacesEnrichmentClient {
  return new GooglePlacesEnrichmentClient(apiKey);
}
