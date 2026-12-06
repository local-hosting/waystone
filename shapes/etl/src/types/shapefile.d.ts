declare module 'shapefile' {
  export function open(
    shp: string | NodeJS.ReadableStream,
    dbf?: string | NodeJS.ReadableStream,
    options?: Record<string, unknown>
  ): Promise<{ read: () => Promise<{ done: boolean; value?: unknown }> }>;
}
