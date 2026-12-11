/**
 * First-paint map style for ws-map createMap.
 * An explicit style URL wins over theme stock names so providers
 * do not load the wrong basemap and hang the style-load poll.
 */
export declare function resolveInitialMapStyle(options: {
    styleUrl?: string | null;
    themeMapStyle?: string | null;
    mapStyleAttr?: string | null;
    systemMapStyle?: string | null;
    provider?: string | null;
    themeName?: string | null;
}): string;
