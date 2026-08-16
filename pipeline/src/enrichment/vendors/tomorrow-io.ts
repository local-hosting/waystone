/** Tomorrow.io forecast enrichment for pipeline ingest. */
import type { WeatherOptions, WeatherResult, WeatherTimeline } from '../types.js';
import { requireAPIKey } from '../http.js';

const DEFAULT_FIELDS = [
  'temperature',
  'temperatureApparent',
  'humidity',
  'windSpeed',
  'windDirection',
  'windGust',
  'precipitationProbability',
  'precipitationIntensity',
  'pressureSurfaceLevel',
  'uvIndex',
  'visibility',
  'cloudCover',
  'weatherCode',
];

function resolveLocation(options: WeatherOptions): { lat: number; lng: number } {
  if ('lat' in options && options.lat != null && 'lng' in options && options.lng != null) {
    return { lat: options.lat, lng: options.lng };
  }
  if ('coordinates' in options && options.coordinates) {
    const [a, b] = options.coordinates;
    if (Math.abs(a) <= 90 && Math.abs(b) <= 180) return { lat: a, lng: b };
    return { lat: b, lng: a };
  }
  throw new Error('Tomorrow.io: lat/lng or coordinates required');
}

export class TomorrowIoEnrichmentClient {
  constructor(private readonly apiKey: string) {}

  async fetchWeather(options: WeatherOptions): Promise<WeatherResult | null> {
    requireAPIKey(this.apiKey, 'Tomorrow.io');
    const { timestep = '1h', fields = DEFAULT_FIELDS, startTime, endTime } = options;
    const { lat, lng } = resolveLocation(options);

    const url = new URL('https://api.tomorrow.io/v4/timelines');
    url.searchParams.set('location', `${lat},${lng}`);
    url.searchParams.set('apikey', this.apiKey);
    url.searchParams.set('fields', fields.join(','));
    url.searchParams.set('timesteps', timestep);
    url.searchParams.set('units', 'metric');
    if (startTime) url.searchParams.set('startTime', startTime);
    if (endTime) url.searchParams.set('endTime', endTime);

    const response = await fetch(url.toString(), {
      headers: { 'accept-encoding': 'deflate, gzip, br' },
    });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Tomorrow.io API error ${response.status}: ${response.statusText}${body ? ` — ${body}` : ''}`);
    }

    const data = await response.json();
    const timelines: WeatherTimeline[] = (data.data?.timelines ?? []).map(
      (tl: Record<string, unknown>) => ({
        timestep: tl.timestep as string,
        startTime: tl.startTime as string,
        endTime: tl.endTime as string,
        intervals: (tl.intervals as Array<Record<string, unknown>>).map((interval) => ({
          startTime: interval.startTime as string,
          values: interval.values as WeatherTimeline['intervals'][0]['values'],
        })),
      })
    );

    return { timelines, location: { lat, lng }, raw: data };
  }
}

export function createTomorrowIoEnrichmentClient(apiKey: string): TomorrowIoEnrichmentClient {
  return new TomorrowIoEnrichmentClient(apiKey);
}
