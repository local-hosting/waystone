/**
 * First-paint map style for ws-map createMap.
 * Host `style-url` (e.g. Corio Mapbox URI) wins over theme stock names so providers
 * do not load the wrong basemap and hang the style-load poll.
 */
export declare function resolveInitialMapStyle(options: {
    styleUrl?: string | null;
    themeMapStyle?: string | null;
    mapStyleAttr?: string | null;
    systemMapStyle?: string | null;
}): string;
