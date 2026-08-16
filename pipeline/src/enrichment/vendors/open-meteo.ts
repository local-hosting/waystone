/** Open-Meteo forecast/historical enrichment for pipeline ingest. */
import type { WeatherOptions, WeatherResult, WeatherTimeline, WeatherInterval } from '../types.js';

const TIMESTEP_MAP: Record<string, 'hourly' | 'daily'> = {
  '1h': 'hourly',
  '1d': 'daily',
};

const DEFAULT_DAILY_FIELDS = [
  'temperature_2m_max',
  'temperature_2m_min',
  'temperature_2m_mean',
  'precipitation_sum',
  'precipitation_probability_max',
  'weather_code',
];

const DEFAULT_HOURLY_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'wind_speed_10m',
  'precipitation',
  'weather_code',
];

const FIELD_NAME_MAP: Record<string, string> = {
  temperature_2m: 'temperature',
  temperature_2m_max: 'temperature',
  temperature_2m_min: 'temperature',
  temperature_2m_mean: 'temperature',
  relative_humidity_2m: 'humidity',
  wind_speed_10m: 'windSpeed',
  precipitation: 'precipitationIntensity',
  precipitation_sum: 'precipitationIntensity',
  precipitation_probability_max: 'precipitationProbability',
  weather_code: 'weatherCode',
};

function resolveLocation(options: WeatherOptions): { lat: number; lng: number } {
  if ('lat' in options && options.lat != null && 'lng' in options && options.lng != null) {
    return { lat: options.lat, lng: options.lng };
  }
  if ('coordinates' in options && options.coordinates) {
    const [a, b] = options.coordinates;
    if (Math.abs(a) <= 90 && Math.abs(b) <= 180) return { lat: a, lng: b };
    return { lat: b, lng: a };
  }
  throw new Error('Open-Meteo: lat/lng or coordinates required');
}

export class OpenMeteoEnrichmentClient {
  async fetchWeather(options: WeatherOptions): Promise<WeatherResult | null> {
    const { timestep = '1d', startTime, endTime } = options;
    const { lat, lng } = resolveLocation(options);
    const resolution = TIMESTEP_MAP[timestep] ?? 'daily';
    const isHistorical = Boolean(startTime);
    const baseUrl = isHistorical
      ? 'https://archive-api.open-meteo.com/v1/archive'
      : 'https://api.open-meteo.com/v1/forecast';
    const fields = resolution === 'daily' ? DEFAULT_DAILY_FIELDS : DEFAULT_HOURLY_FIELDS;

    const params = new URLSearchParams({
      latitude: lat.toString(),
      longitude: lng.toString(),
      timezone: 'auto',
    });
    params.set(resolution, fields.join(','));
    if (startTime) params.set('start_date', startTime.slice(0, 10));
    if (endTime) params.set('end_date', endTime.slice(0, 10));

    const response = await fetch(`${baseUrl}?${params}`);
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Open-Meteo API error ${response.status}: ${response.statusText}${body ? ` — ${body}` : ''}`);
    }

    const data = await response.json();
    const timeseriesData = data[resolution];
    if (!timeseriesData?.time) {
      return { timelines: [], location: { lat, lng }, raw: data };
    }

    const intervals: WeatherInterval[] = timeseriesData.time.map((time: string, i: number) => {
      const values: Record<string, unknown> = {};
      for (const field of fields) {
        const normalized = FIELD_NAME_MAP[field] ?? field;
        values[normalized] = timeseriesData[field]?.[i] ?? null;
      }
      return { startTime: time, values };
    });

    const timeline: WeatherTimeline = {
      timestep: resolution,
      startTime: intervals[0]?.startTime ?? '',
      endTime: intervals[intervals.length - 1]?.startTime ?? '',
      intervals,
    };

    return { timelines: [timeline], location: { lat, lng }, raw: data };
  }
}

export function createOpenMeteoEnrichmentClient(): OpenMeteoEnrichmentClient {
  return new OpenMeteoEnrichmentClient();
}
