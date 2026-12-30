import type { Alias, Plugin } from 'vite';
/**
 * Resolve map SDK paths nested under waystone without adding maplibre / mapbox / maptiler as app deps.
 * MapTiler SDK expects a default export; the production UMD build does not provide one under native ESM.
 */
export declare function waystoneConsumerViteResolveAliases(waystonePackageRoot: string): Alias[];
/** esbuild alias map for optimizeDeps (same paths as {@link waystoneConsumerViteResolveAliases}). */
export declare function waystoneConsumerOptimizeDepsEsbuildAliases(waystonePackageRoot: string): Record<string, string>;
/** Pre-resolve nested map SDK ids (Vite alias alone can miss optimizeDeps edge cases). */
export declare function waystoneConsumerViteResolvePlugin(waystonePackageRoot: string): Plugin;
/** Emit MapLibre worker files as app assets so hosts never serve `/node_modules`. */
export declare function waystoneMapLibreWorkerPlugin(waystonePackageRoot: string): Plugin;
/** Emit Mapbox worker files as app assets so hosts never serve `/node_modules`. */
export declare function waystoneMapboxWorkerPlugin(waystonePackageRoot: string): Plugin;
