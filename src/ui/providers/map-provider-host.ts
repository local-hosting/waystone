import type { BaseUIProvider } from './types';

export type ProtomapsAttributeConfig = {
  apiKey?: string;
  styleUrl?: string;
  pmtilesUrl?: string;
  labelLanguage?: string;
};

/** Map element surface used while registering the selected UI provider. */
export type MapProviderHost = {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  getUIProvider(): BaseUIProvider;
  protomapsConfigFromAttributes(): ProtomapsAttributeConfig;
};

export type EnsureMapProvider = (host: MapProviderHost) => Promise<BaseUIProvider>;

export const MAPLIBRE_STYLE_PROVIDER_IDS = [
  'openfreemap',
  'open-maps',
  'carto',
  'stadia',
  'esri',
  'here',
  'tomtom',
  'azure',
  'osm',
  'overture',
] as const;

export function isMaplibreStyleProvider(providerName: string): boolean {
  return (MAPLIBRE_STYLE_PROVIDER_IDS as readonly string[]).includes(providerName);
}
