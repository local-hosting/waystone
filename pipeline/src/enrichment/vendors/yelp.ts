/**
 * Yelp Fusion enrichment — ratings and reviews for pipeline ingest.
 */
import type { RatingsOptions, RatingsResult, ReviewsOptions, ReviewsResult, Review } from '../types.js';
import { requireAPIKey, assertResponseOk, retryOn429 } from '../http.js';

const PROVIDER = 'Yelp';

export class YelpEnrichmentClient {
  constructor(private readonly apiKey: string) {}

  private yelpFetch(url: string): Promise<Response> {
    return fetch(url, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: 'application/json',
      },
    });
  }

  async fetchRatings(options: RatingsOptions): Promise<RatingsResult | null> {
    requireAPIKey(this.apiKey, PROVIDER);
    const businessId = options.placeId;
    if (!businessId) return null;

    const url = `https://api.yelp.com/v3/businesses/${encodeURIComponent(businessId)}`;
    const response = await retryOn429(() => this.yelpFetch(url), { providerName: PROVIDER });
    await assertResponseOk(response, PROVIDER);
    const data = await response.json();

    return {
      rating: data.rating,
      reviewCount: data.review_count,
      priceLevel: data.price ? data.price.length : undefined,
      dataSource: 'yelp',
      lastUpdated: new Date().toISOString(),
    };
  }

  async fetchReviews(options: ReviewsOptions): Promise<ReviewsResult | null> {
    requireAPIKey(this.apiKey, PROVIDER);
    if (!options.placeId) throw new Error('Yelp: placeId is required for reviews.');

    const limit = Math.min(options.limit ?? 3, 3);
    const businessUrl = `https://api.yelp.com/v3/businesses/${encodeURIComponent(options.placeId)}`;
    const bizResponse = await retryOn429(() => this.yelpFetch(businessUrl), { providerName: PROVIDER });
    await assertResponseOk(bizResponse, PROVIDER);
    const biz = await bizResponse.json();

    const params = new URLSearchParams({
      limit: String(limit),
      sort_by: 'yelp_sort',
    });
    const reviewsUrl = `https://api.yelp.com/v3/businesses/${encodeURIComponent(options.placeId)}/reviews?${params}`;
    const response = await retryOn429(() => this.yelpFetch(reviewsUrl), { providerName: PROVIDER });
    await assertResponseOk(response, PROVIDER);
    const data = await response.json();

    const reviews: Review[] = (data.reviews ?? []).map((r: { rating: number; text: string; time_created?: string; user?: { name?: string } }) => ({
      rating: r.rating,
      text: r.text,
      author: r.user?.name,
      date: r.time_created,
      source: 'Yelp',
    }));

    return {
      reviews,
      averageRating: biz.rating,
      totalReviews: biz.review_count,
      priceLevel: biz.price ? biz.price.length : undefined,
      dataSource: 'yelp',
      lastUpdated: new Date().toISOString(),
    };
  }
}

export function createYelpEnrichmentClient(apiKey: string): YelpEnrichmentClient {
  return new YelpEnrichmentClient(apiKey);
}
