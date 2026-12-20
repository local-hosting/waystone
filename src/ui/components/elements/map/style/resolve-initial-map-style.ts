/**
 * First-paint map style for ws-map createMap.
 * An explicit style URL wins over theme stock names so providers
 * do not load the wrong basemap and hang the style-load poll.
 *
 * Open Maps and Protomaps keep their own tile styles. MapTiler names such as
 * `dataviz` are not forwarded to those providers.
 */
import { themeBackground } from '../../../../utils/map-surface/theme';

const PROVIDERS_WITH_OWN_STYLES = new Set(['open-maps', 'openfreemap', 'protomaps', 'overture']);

export function resolveInitialMapStyle(options: {
  styleUrl?: string | null;
  themeMapStyle?: string | null;
  mapStyleAttr?: string | null;
  systemMapStyle?: string | null;
  provider?: string | null;
  themeName?: string | null;
}): string {
  const styleUrl = options.styleUrl?.trim();
  if (styleUrl) return styleUrl;

  const mapStyleAttr = options.mapStyleAttr?.trim();
  if (mapStyleAttr) return mapStyleAttr;

  if (options.provider && PROVIDERS_WITH_OWN_STYLES.has(options.provider)) {
    return themeBackground(options.themeName ?? 'light');
  }

  const themeMapStyle = options.themeMapStyle?.trim();
  if (themeMapStyle) return themeMapStyle;

  return options.systemMapStyle?.trim() || '';
}
