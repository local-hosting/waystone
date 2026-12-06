/**
 * ws-point without crosswalk-backed accessors (DMA / getFeatureData enrichment).
 * Used by elements-lite/register and other slim embeds.
 */
import { PointSelectRuntime } from './point-select-runtime';
import { type PointOptions } from './point-factory-static';
export type { PointOptions };
export declare class PointVisualElement extends PointSelectRuntime {
}
