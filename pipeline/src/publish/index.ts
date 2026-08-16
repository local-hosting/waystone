/**
 * Publish — write `build/` artifacts to platform Trustbase lockers.
 */

export {
  publishPlatformLockers,
  type PublishPlatformLockersOptions,
  type PublishPlatformLockersResult,
  type PublishLockerSummary,
} from './publish-platform-lockers.js';

import { publishPlatformLockers } from './publish-platform-lockers.js';
import type { PublishContext, PublishStepRunner } from '../pipeline/deliver-types.js';
import { printSectionBox, printSuccess } from '../pipeline/section-box.js';
import { c } from '../pipeline/terminal-color.js';

export const runPublish: PublishStepRunner = async (ctx) => {
  printSectionBox('Trustbase Lockers', 'publish');
  console.log(`  ${c.dim('mode')}     ${ctx.push ? 'push' : 'local write'}`);
  if (ctx.dryRun) console.log(`  ${c.dim('dry-run')}  yes`);
  if (ctx.georef === true) console.log(`  ${c.dim('scope')}   georef only`);
  if (ctx.demographics === true) console.log(`  ${c.dim('scope')}   demographics only`);
  if (ctx.states) console.log(`  ${c.dim('scope')}   census states (protobuf)`);
  if (ctx.cells === false && ctx.markets === false && ctx.states !== true && ctx.georefCells === false && ctx.georefRegions !== true) {
    console.log(`  ${c.dim('scope')}   catalog only`);
  }

  const result = await publishPlatformLockers({
    dryRun: ctx.dryRun,
    push: ctx.push,
    gatewayUrl: ctx.gatewayUrl,
    georef: ctx.georef,
    demographics: ctx.demographics,
    markets: ctx.markets,
    cells: ctx.cells,
    georefCells: ctx.georefCells,
    georefRegions: ctx.georefRegions,
    cellLimit: ctx.cellLimit,
    marketLimit: ctx.marketLimit,
    marketSlugs: ctx.marketSlugs,
    states: ctx.states,
    stateLimit: ctx.stateLimit,
    stateAbbrs: ctx.stateAbbrs,
    skipTiles: ctx.skipTiles,
    resetGeoref: ctx.resetGeoref,
  });

  for (const locker of result.lockers) {
    const did = locker.did ? ` (${locker.did})` : '';
    console.log(`  ${locker.name}: ${locker.itemCount} items${did}`);
  }

  if (result.pushFailures.length > 0) {
    for (const failure of result.pushFailures) {
      console.error(`  push failed ${failure.name}: ${failure.error ?? 'unknown'}`);
    }
    throw new Error('publish push had failures');
  }

  printSuccess(`lockers publish: ${result.pushed ? 'pushed' : 'lockers written'}`);
  return result;
};

export {
  buildBulkRegistryIngestBody,
  buildRegistryPackagesFromPublish,
  censusRegistryPackageId,
  ingestPublishedRegistryPackages,
  resolveVortexHostForPublish,
  shouldIngestRegistryAfterPublish,
  type RegistryIngestOptions,
  type RegistryIngestResult,
  type RegistryPackageBuildInput,
} from './registry-ingest.js';

