import type { LogThemeId } from '@local-hosting/logger';

/** Default @local-hosting/logger palette for waystone runtime, build, and tooling logs. */
export const WAYSTONE_LOG_THEME: LogThemeId = 'solarized-dark';

/** Logger light default used when the map theme is unnamed light. */
export const WAYSTONE_LOG_THEME_LIGHT: LogThemeId = 'solarized-light';

const LOG_THEME_IDS: ReadonlySet<string> = new Set([
  'solarized-dark',
  'solarized-light',
  'gruvbox-dark',
  'gruvbox-light',
  'tokyo-night-dark',
  'tokyo-night-light',
  'dracula-dark',
  'dracula-light',
  'catppuccin-dark',
  'catppuccin-light',
]);

export function isLogThemeId(name: string): name is LogThemeId {
  return LOG_THEME_IDS.has(name);
}

/**
 * Map a ws-map theme onto the matching logger palette.
 * Named schemes keep their logger ids, so Tokyo Night stays night and default dark stays dark.
 */
export function logThemeForMapTheme(mapTheme: string): LogThemeId {
  const name = mapTheme.trim();
  if (isLogThemeId(name)) return name;
  if (name === 'dark' || name.endsWith('-dark')) return WAYSTONE_LOG_THEME;
  return WAYSTONE_LOG_THEME_LIGHT;
}
