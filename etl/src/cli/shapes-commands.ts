import type { Command } from 'commander';
import type { LayerId, SourceId } from '../core/registry.js';
import { printRegistryGraph } from '../core/registry.js';
import { printSuccess } from '../pipeline/log.js';

const SOURCE_IDS = ['us-tiger', 'ca-statcan'] as const;
const LAYER_IDS = ['county', 'state', 'city', 'zip', 'market', 'cell', 'province'] as const;

function parseSourceId(value: string): SourceId {
  if ((SOURCE_IDS as readonly string[]).includes(value)) return value as SourceId;
  throw new Error(`unknown source "${value}" — known: ${SOURCE_IDS.join(', ')}`);
}

function parseLayerId(value: string): LayerId {
  if ((LAYER_IDS as readonly string[]).includes(value)) return value as LayerId;
  throw new Error(`unknown layer "${value}" — known: ${LAYER_IDS.join(', ')}`);
}

export function registerShapesCommands(program: Command): void {
  program
    .command('graph')
    .description('Print source → layer → scheme DAG')
    .action(() => {
      printRegistryGraph();
    });

  program
    .command('status')
    .description('List registered sources and layers')
    .action(async () => {
      const { printRegistryStatus } = await import('../core/registry-actions.js');
      printRegistryStatus();
    });

  const source = program.command('source').description('Fetch or build boundary sources');

  source
    .command('fetch <id>')
    .description('Download raw assets for a source (us-tiger | ca-statcan)')
    .option('--force', 're-download even if staging exists')
    .action(async (id: string, options: { force?: boolean }) => {
      const { runSourcePhase } = await import('../core/registry-actions.js');
      await runSourcePhase(parseSourceId(id), 'fetch', { force: options.force, fetch: true });
      printSuccess(`source fetch ${id}`);
    });

  source
    .command('build <id>')
    .description('Transform staging → canonical GeoJSON for a source')
    .option('--fetch', 'download / regenerate from APIs')
    .action(async (id: string, options: { fetch?: boolean }) => {
      const { runSourcePhase } = await import('../core/registry-actions.js');
      await runSourcePhase(parseSourceId(id), 'build', { fetch: options.fetch });
      printSuccess(`source build ${id}`);
    });

  source
    .command('verify <id>')
    .description('Verify local inputs for a source')
    .action(async (id: string) => {
      const { runSourcePhase } = await import('../core/registry-actions.js');
      await runSourcePhase(parseSourceId(id), 'verify');
      printSuccess(`source verify ${id}`);
    });

  const crosswalk = program.command('crosswalk').description('Crosswalk table compile');

  crosswalk
    .command('build')
    .description('Compile crosswalk targets into data/compile')
    .action(async () => {
      const { runCrosswalkBuild } = await import('../core/registry-actions.js');
      await runCrosswalkBuild();
      printSuccess('crosswalk build');
    });

  const layer = program.command('layer').description('Build or publish entity layers');

  layer
    .command('build <id>')
    .description('Build one layer (market supports --scheme dma --fetch)')
    .option('--scheme <id>', 'market scheme (dma)')
    .option('--fetch', 'regenerate from sources')
    .action(async (id: string, options: { scheme?: string; fetch?: boolean }) => {
      const { runLayerBuild } = await import('../core/registry-actions.js');
      await runLayerBuild(parseLayerId(id), {
        scheme: options.scheme as 'dma' | undefined,
        fetch: options.fetch,
      });
      printSuccess(`layer build ${id}`);
    });

  layer
    .command('publish [id]')
    .description('Export layer(s) to data/publish (omit id for full CDN build)')
    .action(async (id: string | undefined) => {
      const { runLayerPublish } = await import('../core/registry-actions.js');
      await runLayerPublish(id ? parseLayerId(id) : undefined);
      printSuccess(id ? `layer publish ${id}` : 'publish');
    });

  program
    .command('publish')
    .description('Build all layers → data/publish/ (alias: dist)')
    .option('--dry-run', 'validate inputs; write nothing')
    .option('--no-markets', 'skip Nielsen DMA / cell bundle dma layers')
    .option('--canada-only', 'export Canada CSD places only')
    .action(async (options: { dryRun?: boolean; noMarkets?: boolean; canadaOnly?: boolean }) => {
      const { runShapesCdn } = await import('../etl/core/publish/export-globe.js');
      await runShapesCdn({
        dryRun: options.dryRun,
        includeMarkets: options.noMarkets ? false : undefined,
        canadaOnly: options.canadaOnly,
        skipUs: options.canadaOnly,
        skipCrosswalkEnsure: options.canadaOnly,
      });
    });

  program
    .command('verify')
    .description('Verify ingest inputs and optionally publish tree')
    .option('--publish', 'also verify data/publish for deploy')
    .action(async (options: { publish?: boolean }) => {
      const { runShapesVerify } = await import('../core/registry-actions.js');
      await runShapesVerify({ publish: options.publish });
      printSuccess('verify');
    });

  program
    .command('clean [target]')
    .description('Clean sources, crosswalk compile, or publish tree (default: all)')
    .action(async (target: string | undefined) => {
      const resolved =
        target === 'sources' || target === 'crosswalk' || target === 'publish' || target === 'all'
          ? target
          : 'all';
      if (target && target !== resolved) {
        throw new Error(`clean: unknown target "${target}" — use sources | crosswalk | publish | all`);
      }
      const { runShapesClean } = await import('../core/registry-actions.js');
      await runShapesClean(resolved);
      printSuccess(`clean ${resolved}`);
    });
}
