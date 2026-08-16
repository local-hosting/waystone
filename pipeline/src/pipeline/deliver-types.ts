/**
 * Deliver-phase step ids and publish context.
 */

export type DeliverStepId = 'publish' | 'announce' | 'pack';

export { DELIVER_STEP_ORDER } from './order.js';

export type PublishContext = {
  push?: boolean;
  gatewayUrl?: string;
  dryRun?: boolean;
  georef?: boolean;
  demographics?: boolean;
  markets?: boolean;
  states?: boolean;
  stateLimit?: number;
  stateAbbrs?: string[];
  cells?: boolean;
  georefCells?: boolean;
  /** Publish legacy geo-region-{id} shape lockers (default off — shapes on CDN). */
  georefRegions?: boolean;
  cellLimit?: number;
  marketLimit?: number;
  marketSlugs?: string[];
  code?: string;
  place?: string;
  lat?: number;
  lng?: number;
  /** Pack profile: `platform` (default) | `edge-local`. */
  profile?: string;
  /** Stacks to include in pack manifest (default: all known stacks with `build/` output). */
  stacks?: string[];
  skipTiles?: boolean;
  /** Drop local georef platform lockers before publish (fresh ledger Genesis). */
  resetGeoref?: boolean;
};

export type PublishStepRunner = (ctx: PublishContext) => Promise<unknown>;
