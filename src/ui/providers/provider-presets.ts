import { buildOvertureBasemapStyle, overtureBasemapTheme } from './overture-basemap';
import type { UIProviderConfig } from './types';

export type MapLibrePreset = {
  styleUrl?: string;
  styleUrls?: { light?: string; dark?: string };
  rasterTileUrl?: string;
  rasterTileUrlTemplate?: string;
  attribution?: string;
  apiKeyParam?: string;
  credentialRequired?: boolean;
};

export const MAPLIBRE_PROVIDER_PRESETS: Record<string, MapLibrePreset> = {
  openfreemap: {
    styleUrls: {
      light: 'https://tiles.openfreemap.org/styles/bright',
      dark: 'https://tiles.openfreemap.org/styles/dark',
    },
  },
  carto: {
    styleUrls: {
      light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    },
  },
  stadia: {
    styleUrls: {
      light: 'https://tiles.stadiamaps.com/styles/alidade_smooth.json',
      dark: 'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json',
    },
    apiKeyParam: 'api_key',
  },
  esri: {
    styleUrl:
      'https://basemaps.arcgis.com/arcgis/rest/services/World_Basemap_v2/VectorTileServer/resources/styles/root.json',
    apiKeyParam: 'token',
  },
  here: {
    rasterTileUrlTemplate:
      'https://2.base.maps.ls.hereapi.com/maptile/2.1/maptile/newest/normal.day/{z}/{x}/{y}/256/png',
    apiKeyParam: 'apikey',
    attribution: '© HERE · © OpenStreetMap contributors',
    credentialRequired: true,
  },
  tomtom: {
    rasterTileUrlTemplate:
      'https://api.tomtom.com/map/1/tile/basic/main/{z}/{x}/{y}.png',
    apiKeyParam: 'key',
    attribution: '© TomTom',
    credentialRequired: true,
  },
  azure: {
    rasterTileUrlTemplate:
      'https://atlas.microsoft.com/map/tile?api-version=2.0&tilesetId=microsoft.base.road&zoom={z}&x={x}&y={y}',
    apiKeyParam: 'subscription-key',
    attribution: '© Microsoft',
    credentialRequired: true,
  },
  osm: {
    rasterTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
  },
};

export function presetForProvider(providerId: string): MapLibrePreset | undefined {
  if (providerId === 'open-maps') return MAPLIBRE_PROVIDER_PRESETS.openfreemap;
  return MAPLIBRE_PROVIDER_PRESETS[providerId];
}

function isStockThemeStyleUrl(providerId: string, styleUrl: string): boolean {
  const preset = presetForProvider(providerId);
  return [preset?.styleUrls?.light, preset?.styleUrls?.dark, preset?.styleUrl]
    .some((candidate) => candidate === styleUrl);
}

export function resolvePresetStyle(
  providerId: string,
  config: UIProviderConfig,
  styleName?: string
): string | Record<string, unknown> | null {
  const configuredStyle = config.styleUrl?.trim();
  if (configuredStyle && !isStockThemeStyleUrl(providerId, configuredStyle)) {
    return configuredStyle;
  }

  if (providerId === 'overture') {
    const release = typeof config.release === 'string' ? config.release : undefined;
    return buildOvertureBasemapStyle({
      theme: overtureBasemapTheme(styleName),
      release,
    });
  }

  if (config.rasterTileUrl?.trim()) {
    return {
      version: 8,
      sources: {
        waystoneRaster: {
          type: 'raster',
          tiles: [config.rasterTileUrl.trim()],
          tileSize: 256,
        },
      },
      layers: [
        {
          id: 'waystone-raster',
          type: 'raster',
          source: 'waystoneRaster',
        },
      ],
    };
  }

  const key = styleName?.trim().toLowerCase();
  const dark = key === 'dark' || key === 'dataviz-dark' || Boolean(key?.endsWith('-dark'));
  const preset = presetForProvider(providerId);
  if (config.styleUrls?.[dark ? 'dark' : 'light']?.trim()) {
    return config.styleUrls[dark ? 'dark' : 'light']!.trim();
  }
  if (dark && preset?.styleUrls?.dark) return preset.styleUrls.dark;
  if (preset?.styleUrls?.light) return preset.styleUrls.light;
  if (preset?.styleUrl) return preset.styleUrl;

  if (preset?.rasterTileUrl) {
    return {
      version: 8,
      sources: {
        waystoneRaster: {
          type: 'raster',
          tiles: [preset.rasterTileUrl],
          tileSize: 256,
          attribution: preset.attribution,
        },
      },
      layers: [
        {
          id: 'waystone-raster',
          type: 'raster',
          source: 'waystoneRaster',
        },
      ],
    };
  }

  return null;
}
