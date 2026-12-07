export type WsMapDisplayConfig = {
  provider: string;
  apiKey?: string;
  accessToken?: string;
  styleUrl?: string;
  styleUrls?: { light?: string; dark?: string };
};

export type WsMapDisplayTheme = 'light' | 'dark' | string;

export function resolveWsMapStyleUrl(
  config: WsMapDisplayConfig,
  theme: WsMapDisplayTheme,
): string | undefined {
  if (config.styleUrl?.trim()) return config.styleUrl.trim();
  const fromTheme =
    theme === 'dark'
      ? config.styleUrls?.dark?.trim()
      : config.styleUrls?.light?.trim();
  if (fromTheme) return fromTheme;
  return config.styleUrls?.light?.trim() || config.styleUrls?.dark?.trim() || undefined;
}

/** Attribute bag for a declarative `<ws-map>` from provider config and an app theme. */
export function buildWsMapDisplayAttrs(
  config: WsMapDisplayConfig,
  theme: WsMapDisplayTheme,
): Record<string, string> {
  const styleUrl = resolveWsMapStyleUrl(config, theme);
  return {
    provider: config.provider,
    theme,
    ...(config.apiKey ? { 'api-key': config.apiKey } : {}),
    ...(config.accessToken ? { 'access-token': config.accessToken } : {}),
    ...(styleUrl ? { 'style-url': styleUrl } : {}),
  };
}
