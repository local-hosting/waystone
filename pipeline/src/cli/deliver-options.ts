import type { Command } from 'commander';
import { PLATFORM_VORTEX_CODES } from '../lockers/constants.js';
import type { PublishContext } from '../pipeline/deliver-types.js';

export interface DeliverCliOptions {
  push?: boolean;
  dryRun?: boolean;
  gateway?: string;
  georefOnly?: boolean;
  demographicsOnly?: boolean;
  catalogOnly?: boolean;
  cells?: boolean;
  georefCells?: boolean;
  georefRegions?: boolean;
  cellsLimit?: number;
  marketsLimit?: number;
  marketSlug?: string[];
  code?: string;
  place?: string;
  lat?: number;
  lng?: number;
  catalog?: boolean;
  profile?: string;
  stacks?: string;
  skipTiles?: boolean;
  resetGeoref?: boolean;
}

export function addDeliverOptions(command: Command): Command {
  return command
    .option('--push', 'push lockers to sync gateway after publish')
    .option('--dry-run', 'deliver dry-run (no writes)')
    .option('--gateway <url>', 'Rally / sync gateway URL for push')
    .option('--georef-only', 'publish georef catalog + georef cells only')
    .option('--demographics-only', 'publish demographics catalog + DMA market lockers only')
    .option('--catalog-only', 'publish catalog lockers only (no DMA or cell shards)')
    .option('--cells', 'include legacy per-H3 census cell lockers')
    .option('--georef-cells', 'include georef cell lockers')
    .option('--georef-regions', 'publish legacy geo-region-{id} DMA shape lockers')
    .option('--cells-limit <n>', 'limit legacy cell locker count', (value) => Number(value))
    .option('--states', 'publish US state platform lockers (protobuf) instead of DMA markets')
    .option('--markets-limit <n>', 'limit DMA market locker count', (value) => Number(value))
    .option('--states-limit <n>', 'limit state locker count', (value) => Number(value))
    .option('--state <abbr>', 'publish one state locker (repeatable)', (value, previous: string[] = []) => [...previous, value])
    .option('--market-slug <slug>', 'publish one DMA market locker by slug (repeatable)', (value, previous: string[] = []) => [...previous, value])
    .option('--code <code>', 'Vortex pairing code (announce)')
    .option('--place <h3>', 'Vortex place H3 cell (announce)')
    .option('--lat <n>', 'latitude for announce place resolution', (value) => Number(value))
    .option('--lng <n>', 'longitude for announce place resolution', (value) => Number(value))
    .option('--catalog', 'announce DOPPLER-PLATFORM bootstrap code')
    .option('--profile <name>', 'pack profile (platform | edge-local)')
    .option('--stacks <ids>', 'comma-separated stack ids for pack manifest')
    .option('--skip-tiles', 'skip DMA PMTiles on geo-catalog locker')
    .option(
      '--reset-georef',
      'remove local geo-catalog, geo-crosswalks, and geo-region-* lockers before publish'
    );
}

export function deliverContextFromOptions(options: DeliverCliOptions): PublishContext {
  const ctx: PublishContext = {
    push: options.push,
    dryRun: options.dryRun,
    gatewayUrl: options.gateway,
    cellLimit: options.cellsLimit,
    marketLimit: options.marketsLimit,
    marketSlugs: options.marketSlug?.length ? options.marketSlug : undefined,
    states: options.states,
    stateLimit: options.statesLimit,
    stateAbbrs: options.state?.length ? options.state : undefined,
    code: options.code,
    place: options.place,
    lat: options.lat,
    lng: options.lng,
    profile: options.profile,
    skipTiles: options.skipTiles,
    resetGeoref: options.resetGeoref,
    stacks: options.stacks
      ?.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };

  if (options.georefOnly) {
    ctx.georef = true;
    ctx.demographics = false;
    ctx.markets = false;
    ctx.cells = false;
    ctx.georefCells = false;
  }
  if (options.states) {
    ctx.states = true;
    ctx.markets = false;
  }
  if (options.demographicsOnly) {
    ctx.georef = false;
    ctx.demographics = true;
    ctx.georefCells = false;
  }
  if (options.catalogOnly) {
    ctx.markets = false;
    ctx.cells = false;
    ctx.georefCells = false;
    ctx.georefRegions = false;
  }
  if (options.cells) {
    ctx.cells = true;
  }
  if (options.georefCells) {
    ctx.georefCells = true;
  }
  if (options.georefRegions) {
    ctx.georefRegions = true;
  }
  if (options.catalog) {
    ctx.code = PLATFORM_VORTEX_CODES.platform;
  }

  if (ctx.markets === undefined && !options.catalogOnly) {
    ctx.markets = true;
  }
  if (ctx.cells === undefined) {
    ctx.cells = false;
  }

  return ctx;
}
