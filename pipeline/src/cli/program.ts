import { Command } from 'commander';
import { resolveIngestRequest } from '../ingest/request.js';
import { COMPILE_STEP_ORDER, PIPELINE_MAX_STEP } from '../pipeline/order.js';
import type { CompileStepId } from '../pipeline/types.js';
import { addDeliverOptions, deliverContextFromOptions, type DeliverCliOptions } from './deliver-options.js';
import { passthroughArgs, setPassthroughArgs } from './passthrough.js';
import { runAdapterPhaseCommand, type AdapterPhaseCliOptions } from './adapter-phase.js';
import { resetStepSections, printSuccess } from '../pipeline/log.js';
import { printSectionBox } from '../pipeline/section-box.js';

type JsonCapable = { json?: boolean };

function printJson(data: Record<string, unknown>, json?: boolean): void {
  if (json) {
    console.log(JSON.stringify({ ok: true, ...data }, null, 2));
  }
}

/** Parent `cdn` options apply when a subcommand runs (Commander does not merge them into subcommand opts). */
function cdnParentOpt(command: Command, key: string): unknown {
  return command.parent?.opts()?.[key];
}

function resolveCdnMarkets(
  options: { markets?: boolean; noMarkets?: boolean },
  command: Command
): boolean {
  const parentMarkets = cdnParentOpt(command, 'markets');
  const parentNoMarkets = cdnParentOpt(command, 'noMarkets');
  if (options.noMarkets === true || parentNoMarkets === true) return false;
  if (options.markets === false || parentMarkets === false) return false;
  return true;
}
function parseMaxStep(step: string | undefined, to: number | undefined): number {
  const maxStep = to ?? (step ? Number(step) : undefined);
  if (maxStep === undefined || !Number.isInteger(maxStep)) {
    throw new Error(`Missing max step — use: yarn pipeline --to <n>  (1–${PIPELINE_MAX_STEP})`);
  }
  return maxStep;
}

async function runPipelineCommand(
  step: string | undefined,
  options: DeliverCliOptions & {
    to?: number;
    fetch?: boolean;
    download?: boolean;
    ingest?: string;
    stack?: string;
    json?: boolean;
  }
): Promise<void> {
  const maxStep = parseMaxStep(step, options.to);
  const passthrough = passthroughArgs();
  const publish = deliverContextFromOptions(options);

  const { runPipelineToStep } = await import('../pipeline/run-to-step.js');
  const result = await runPipelineToStep({
    maxStep,
    ingestFetch: options.fetch === true || options.download === true,
    ingestSource: options.ingest,
    ingestPassthrough: passthrough.length ? passthrough : undefined,
    stacks: options.stack ? [options.stack] : undefined,
    publish,
  });

  if (options.json) {
    printJson(result as unknown as Record<string, unknown>, true);
  } else {
    printSuccess(`pipeline through step ${result.maxStep}`);
    for (const s of result.steps) {
      console.log(`  ${s.n}. ${s.id}`);
    }
  }
}

const PIPELINE_HELP = `
Examples:
  yarn pipeline --to 7            ingest → validate (compile)
  yarn pipeline 7                 same (positional max)
  yarn pipeline 10 --fetch --push full refresh + lockers push
  yarn pipeline 1 --fetch         ingest only, download
  yarn pipeline list              show step registry

Globe static site:
  yarn build                      build dist/ (shapes for Vercel)
  yarn publish                    build dist/ + deploy to Vercel
  yarn ingest:canada:provinces    Canada province/territory boundaries
  yarn ingest:canada:places       Canada census subdivisions (all provinces)
`;

export function buildProgram(): Command {
  const program = new Command();

  program
    .name('globe')
    .description('Globe static site — ingest shapes, build dist/, publish lockers')
    .version('0.1.0')
    .showHelpAfterError();

  const pipeline = program
    .command('pipeline')
    .description(`Run numbered steps 1–${PIPELINE_MAX_STEP} in order`)
    .addHelpText('after', PIPELINE_HELP);

  pipeline
    .command('list')
    .description('Show step registry')
    .action(async () => {
      const { formatStepsList } = await import('../pipeline/run-to-step.js');
      console.log(formatStepsList());
    });

  addDeliverOptions(
    pipeline
      .command('run [step]')
      .description('Run steps 1 through N')
      .option('-t, --to <number>', 'max step number', (value) => Number(value))
      .option('--fetch', 'download / regenerate ingest sources')
      .option('--download', 'alias for --fetch')
      .option('--ingest <source>', 'ingest source alias (census, fcc, all, …)')
      .option('--stack <name>', 'compile stack alias (georef, demographics, …)')
      .option('--json', 'machine-readable result')
  ).action(async (step: string | undefined, options) => {
    await runPipelineCommand(step, options);
  });

  program
    .command('ingest [source]')
    .description('Step 1 — ingest census, nielsen, fcc into adapters/*/data')
    .option('--fetch', 'download / regenerate')
    .option('--download', 'alias for --fetch')
    .option('--json', 'JSON output')
    .action(async (source: string | undefined, options: JsonCapable & { fetch?: boolean; download?: boolean }) => {
      const { sources, passthrough } = resolveIngestRequest(source, passthroughArgs());
      const { ingestSources } = await import('../pipeline/run.js');
      const result = await ingestSources(sources, {
        fetch: options.fetch || options.download,
        passthrough: passthrough.length ? passthrough : undefined,
      });
      printJson(result, options.json);
    });

  program
    .command('stacks')
    .description('List compile stacks and step chains')
    .action(async () => {
      const { listStacks } = await import('../pipeline/run.js');
      for (const stack of listStacks()) {
        const deps = stack.dependsOn?.length ? ` (after ${stack.dependsOn.join(', ')})` : '';
        console.log(`${stack.id}${deps}`);
        console.log(`  ${stack.description}`);
        console.log(`  compile: ${stack.compile.join(' → ')}`);
      }
    });

  program
    .command('compile [stack]')
    .alias('build')
    .description('Compile georef/demographics stacks into adapters/*/build')
    .option('--json', 'JSON output')
    .action(async (stack: string | undefined, options: JsonCapable) => {
      if (stack === 'globe') {
        const { runGlobeBuild } = await import('../export/run-globe-build.js');
        await runGlobeBuild();
        return;
      }
      const { resolveStackIds } = await import('../stacks/definitions.js');
      const { compileStacks } = await import('../pipeline/run.js');
      const result = await compileStacks(resolveStackIds(stack));
      printJson(result as unknown as Record<string, unknown>, options.json);
    });

  for (const stepId of COMPILE_STEP_ORDER) {
    program
      .command(`${stepId} [stack]`)
      .description(`Compile step: ${stepId}`)
      .option('--json', 'JSON output')
      .action(async (stack: string | undefined, options: JsonCapable) => {
        const { resolveStackIds } = await import('../stacks/definitions.js');
        const { runCompileStepForStacks } = await import('../pipeline/run.js');
        const result = await runCompileStepForStacks(stepId as CompileStepId, resolveStackIds(stack));
        printJson(result as unknown as Record<string, unknown>, options.json);
      });
  }

  const lockers = program
    .command('lockers')
    .description('Deliver crosswalks + H3 cells to Trustbase lockers');

  for (const stepId of ['publish', 'announce', 'pack'] as const) {
    const description =
      stepId === 'publish'
        ? 'Write build/ artifacts to platform Trustbase lockers'
        : stepId === 'announce'
          ? 'Vortex place rules and pairing announcements'
          : 'Offline / edge bundle manifest over build/ artifacts';

    addDeliverOptions(
      lockers
        .command(stepId, stepId === 'publish' ? { isDefault: true } : undefined)
        .description(description)
        .option('--json', 'JSON output')
    ).action(async (options: DeliverCliOptions & JsonCapable) => {
      const { deliverSteps } = await import('../pipeline/run.js');
      const deliver = await deliverSteps([stepId], deliverContextFromOptions(options));
      printJson(deliver as unknown as Record<string, unknown>, options.json);
    });
  }

  const dist = program
    .command('dist')
    .alias('cdn')
    .description('Build globe-static dist/ (GeoJSON shards, indexes, viewer) for Vercel');

  dist
    .option('--dry-run', 'validate census + nielsen inputs; write nothing')
    .option('--json', 'JSON output (dry-run manifest only)')
    .option('--markets', 'export Nielsen DMA shapes (default: on)')
    .option('--no-markets', 'skip Nielsen DMA / cell bundle dma layers')
    .option('--skip-georef', 'skip georef crosswalk/derive ensure before export')
    .option('--skip-us', 'skip US census/georef layers')
    .option('--canada-only', 'export Canada CSD places only (implies --skip-us --skip-georef)')
    .option('--clean', 'wipe dist/ before export (default: preserve existing output)')
    .option(
      '--only <step>',
      're-export one layer into existing build: states, cell-layers'
    )
    .action(async (
      options: JsonCapable & {
        dryRun?: boolean;
        markets?: boolean;
        noMarkets?: boolean;
        only?: string;
        skipGeoref?: boolean;
        skipUs?: boolean;
        canadaOnly?: boolean;
        clean?: boolean;
      },
      command: Command
    ) => {
      if (options.only) {
        const { runGlobeCdnPartial, parseGlobeCdnPartialStep } = await import('../export/export-globe-partial.js');
        await runGlobeCdnPartial({ step: parseGlobeCdnPartialStep(options.only)! });
        return;
      }
      if (options.dryRun) {
        const { runGlobeCdn, exportGlobeCdn } = await import('../export/export-globe.js');
        if (options.json) {
          const { manifest } = await exportGlobeCdn({
            dryRun: true,
            includeMarkets: options.markets,
            skipMaptilerVerify: true,
          });
          printJson(manifest as unknown as Record<string, unknown>, true);
        } else {
          await runGlobeCdn({
            dryRun: true,
            includeMarkets: resolveCdnMarkets(options, command),
            skipUs: options.canadaOnly || options.skipUs,
            canadaOnly: options.canadaOnly,
            skipMaptilerVerify: true,
          });
        }
        return;
      }
      const { runGlobeCdn } = await import('../export/export-globe.js');
      await runGlobeCdn({
        includeMarkets: resolveCdnMarkets(options, command),
        skipGeorefEnsure: options.canadaOnly || options.skipGeoref,
        skipUs: options.canadaOnly || options.skipUs,
        canadaOnly: options.canadaOnly,
        cleanDist: options.clean === true,
      });
    });

  dist
    .command('maptiler')
    .description('Verify MAPTILER_KEY (server + globe CDN referrer allowlist)')
    .option('--referer <url>', 'Check a single Referer host instead of the default allowlist')
    .option('--json', 'JSON output')
    .action(async (options: { referer?: string; json?: boolean }) => {
      const { resolveMaptilerKey } = await import('../export/write-view-assets.js');
      const {
        verifyMaptilerAllowlist,
        verifyMaptilerKey,
        GLOBE_CDN_MAPTILER_ALLOWLIST,
        maptilerDashboardOrigins,
      } = await import('../export/verify-maptiler-key.js');

      const key = resolveMaptilerKey();
      if (!key) {
        const payload = { ok: false, error: 'MAPTILER_KEY not set (env or packages/geokit/.env)' };
        if (options.json) {
          printJson(payload, true);
        } else {
          console.error(payload.error);
          process.exitCode = 1;
        }
        return;
      }

      if (options.referer) {
        const result = await verifyMaptilerKey(key, { referer: options.referer });
        const payload = { ok: result.ok, keyPresent: true, referer: options.referer, ...result };
        if (options.json) {
          printJson(payload, true);
        } else if (result.verified) {
          printSuccess(`maptiler key verified for ${options.referer}`);
        } else {
          console.error(result.error ?? result.warning ?? 'maptiler verification failed');
          process.exitCode = 1;
        }
        return;
      }

      const check = await verifyMaptilerAllowlist(key);
      if (options.json) {
        printJson(check as unknown as Record<string, unknown>, true);
        if (!check.ok) process.exitCode = 1;
        return;
      }

      if (check.server.verified) {
        printSuccess('maptiler key verified (unrestricted or server-side allowed)');
      }
      console.log(`  key ${key.slice(0, 8)}…${key.slice(-4)}`);
      for (const entry of check.allowlist) {
        if (entry.verified) {
          console.log(`  ${entry.host}: verified`);
        } else if (entry.warning) {
          console.log(`  ${entry.host}: ${entry.warning}`);
        } else if (entry.error) {
          console.error(`  ${entry.host}: ${entry.error}`);
        }
      }
      if (!check.ok) {
        console.error(
          `maptiler allowlist incomplete — in MapTiler dashboard add (one per line, no https://): ${maptilerDashboardOrigins(GLOBE_CDN_MAPTILER_ALLOWLIST).join(', ')}`
        );
        process.exitCode = 1;
      } else {
        printSuccess('maptiler allowlist check passed');
      }
    });

  program
    .command('deploy')
    .description('Build dist/ and deploy to Vercel (production)')
    .option('--preview', 'preview deploy instead of production')
    .option('--markets', 'include Nielsen DMA shapes (default: on)')
    .option('--no-markets', 'skip Nielsen DMA / cell bundle dma layers')
    .option('--skip-georef', 'skip georef crosswalk/derive ensure before build')
    .option('--canada-only', 'build Canada CSD places only')
    .action(async (
      options: {
        preview?: boolean;
        markets?: boolean;
        noMarkets?: boolean;
        skipGeoref?: boolean;
        skipUs?: boolean;
        canadaOnly?: boolean;
        clean?: boolean;
      },
      command: Command
    ) => {
      const { runGlobeCdn } = await import('../export/export-globe.js');
      await runGlobeCdn({
        publish: true,
        preview: options.preview,
        includeMarkets: resolveCdnMarkets(options, command),
        skipGeorefEnsure: options.canadaOnly || options.skipGeoref,
        canadaOnly: options.canadaOnly,
      });
    });

  // deprecated alias: globe cdn publish
  dist
    .command('publish')
    .description('Deprecated — use: yarn publish or globe deploy')
    .option('--preview', 'preview deploy instead of production')
    .option('--markets', 'export Nielsen DMA shapes (default: on)')
    .option('--no-markets', 'skip Nielsen DMA / cell bundle dma layers')
    .action(async (options: { preview?: boolean; markets?: boolean; noMarkets?: boolean }, command: Command) => {
      console.warn('  deprecated: use `yarn publish` or `globe deploy` instead of `cdn publish`');
      const { runGlobeCdn } = await import('../export/export-globe.js');
      await runGlobeCdn({
        publish: true,
        preview: options.preview,
        includeMarkets: resolveCdnMarkets(options, command),
      });
    });

  const adapterPhases: AdapterPhase[] = ['clean', 'stage', 'build', 'export'];
  const adapter = program
    .command('adapter')
    .description('Per-adapter lifecycle — clean, stage, build, export');

  for (const phase of adapterPhases) {
    const phaseCmd = adapter
      .command(`${phase} [source]`)
      .description(
        phase === 'clean'
          ? 'Remove gitignored adapter dirs (source: census | fcc | nielsen | all)'
          : phase === 'stage'
            ? 'Download raw assets into adapters/*/staging'
            : phase === 'build'
              ? 'Transform staging → adapters/*/data (alias: ingest)'
              : 'Publish deliverables (census: counties; nielsen: dma; yarn cdn merges both)'
      )
      .option('--fetch', 'build: download / regenerate from APIs')
      .option('--download', 'alias for --fetch')
      .option('--force', 'clean: remove committed reference data (nielsen)')
      .option('--dry-run', 'clean/export: report without writing')
      .option('--data', 'clean: remove data/ only')
      .option('--staging', 'clean: remove staging/ only')
      .option('--compile', 'clean: remove compile/build/ only (census)')
      .option('--deliver', 'clean: remove deliver/dist/ only')
      .option('--publish', 'export: deploy to Vercel after export')
      .option('--preview', 'export: preview deploy instead of production')
      .option('--json', 'JSON output');

    phaseCmd.action(async (source: string | undefined, options: AdapterPhaseCliOptions) => {
      const result = await runAdapterPhaseCommand(phase, source, options);
      printJson(result as unknown as Record<string, unknown>, options.json);
      if (!options.json) {
        printSuccess(`adapter ${phase}: ${result.sources.join(', ')}`);
      }
    });
  }

  const download = program
    .command('download')
    .description('Download raw staging assets (Census TIGER, etc.)');

  download
    .command('tiger-zcta')
    .description('Download national ZCTA520 shapefile (~500MB) → adapters/census/staging/tiger')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .action(async (options: { force?: boolean; year?: string }) => {
      const { downloadTigerZcta } = await import('../../adapters/census/tiger/download.js');
      await downloadTigerZcta({ force: options.force, year: options.year });
      printSuccess('tiger-zcta download done', 'yarn ingest:us:zcta');
    });

  download
    .command('tiger-county')
    .description('Download national county shapefile → adapters/census/staging/tiger')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .action(async (options: { force?: boolean; year?: string }) => {
      const { downloadTigerCounty } = await import('../../adapters/census/tiger/download.js');
      await downloadTigerCounty({ force: options.force, year: options.year });
      printSuccess('tiger-county download done', 'yarn ingest:us:counties');
    });

  download
    .command('tiger-state')
    .description('Download national state shapefile → adapters/census/staging/tiger')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .action(async (options: { force?: boolean; year?: string }) => {
      const { downloadTigerState } = await import('../../adapters/census/tiger/download.js');
      await downloadTigerState({ force: options.force, year: options.year });
      printSuccess('tiger-state download done', 'yarn ingest:us:states');
    });

  download
    .command('tiger-tract')
    .description('Download state tract shapefile → adapters/census/staging/tiger')
    .requiredOption('--state <fips>', '2-digit state FIPS (e.g. 48 for TX)')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .action(async (options: { state: string; force?: boolean; year?: string }) => {
      const { downloadTigerTract } = await import('../../adapters/census/tiger/download.js');
      await downloadTigerTract({
        stateFips: options.state,
        force: options.force,
        year: options.year,
      });
      printSuccess('tiger-tract download done', 'yarn ingest census --fetch -- --tiger');
    });
  download
    .command('tiger-place')
    .description('Download state place (city/CDP) shapefile(s) → adapters/census/staging/tiger')
    .option('--state <fips>', '2-digit state FIPS (e.g. 06 for CA)')
    .option('--all', 'download all US states + DC + PR')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .action(async (options: { state?: string; all?: boolean; force?: boolean; year?: string }) => {
      const { downloadTigerPlaces } = await import('../../adapters/census/tiger/download.js');
      await downloadTigerPlaces({
        stateFips: options.state,
        all: options.all,
        force: options.force,
        year: options.year,
      });
      printSuccess('tiger-place download done', 'yarn ingest:us:places');
    });

  download
    .command('canada-csd')
    .description('Download Statistics Canada 2021 census subdivision (CSD) shapefile')
    .option('--force', 're-download even if zip exists')
    .option('--url <url>', 'override CANADA_CSD_DOWNLOAD_URL')
    .action(async (options: { force?: boolean; url?: string }) => {
      const { downloadCanadaCsd } = await import('../../adapters/canada/download.js');
      await downloadCanadaCsd({ force: options.force, url: options.url });
      printSuccess('canada-csd download done', 'yarn sync:canada-csd');
    });

  download
    .command('canada-pr')
    .description('Download Statistics Canada 2021 province/territory (PR) boundaries')
    .option('--force', 're-download even if zip exists')
    .action(async (options: { force?: boolean }) => {
      const { downloadCanadaProvinces } = await import('../../adapters/canada/download-provinces.js');
      await downloadCanadaProvinces({ force: options.force });
      printSuccess('canada-pr download done', 'yarn sync:canada-pr');
    });

  const sync = program
    .command('sync')
    .description('Download + ingest shortcuts (same as yarn sync:* scripts)');

  sync
    .command('tiger-zcta')
    .description('Download national ZCTA520 shapefile and ingest GeoJSON')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .action(async (options: { force?: boolean; year?: string }) => {
      const { downloadTigerZcta } = await import('../../adapters/census/tiger/download.js');
      await downloadTigerZcta({ force: options.force, year: options.year });
      const { ingestSources } = await import('../pipeline/run.js');
      const result = await ingestSources(['census'], {
        fetch: true,
        passthrough: ['--tiger'],
      });
      printSuccess('tiger-zcta sync done', `zcta: ${result.sources.join(', ')}`);
    });
  sync
    .command('tiger-county')
    .description('Download national county shapefile and ingest counties/all.json')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .option('--rebuild-dma', 'rebuild nielsen DMA shapes from ingested counties')
    .action(async (options: { force?: boolean; year?: string; rebuildDma?: boolean }) => {
      const { downloadTigerCounty } = await import('../../adapters/census/tiger/download.js');
      const { ingestTigerCounties } = await import('../../adapters/census/tiger/ingest-county.js');
      await downloadTigerCounty({ force: options.force, year: options.year });
      const count = await ingestTigerCounties();
      let dmaCount: number | undefined;
      if (options.rebuildDma && count > 0) {
        const { rebuildNielsenDmaFromCounties } = await import(
          '../../adapters/nielsen/rebuild-dma.js'
        );
        dmaCount = rebuildNielsenDmaFromCounties();
      }
      const detail =
        dmaCount != null
          ? `${count.toLocaleString()} counties, ${dmaCount} DMA shapes`
          : `${count.toLocaleString()} counties ingested`;
      printSuccess('tiger-county sync done', detail);
    });

  sync
    .command('tiger-state')
    .description('Download national state shapefile and ingest states/all.json')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .action(async (options: { force?: boolean; year?: string }) => {
      const { downloadTigerState } = await import('../../adapters/census/tiger/download.js');
      const { ingestTigerStates } = await import('../../adapters/census/tiger/ingest-state.js');
      await downloadTigerState({ force: options.force, year: options.year });
      const count = await ingestTigerStates();
      printSuccess('tiger-state sync done', count > 0 ? `${count} states` : undefined);
    });

  sync
    .command('tiger-place')
    .description('Download TIGER place shapefiles and ingest per-state GeoJSON')
    .option('--state <fips>', '2-digit state FIPS (e.g. 06 for CA)')
    .option('--all', 'download + ingest all US states + DC + PR')
    .option('--force', 're-download even if zip exists')
    .option('--year <year>', 'TIGER vintage (default: CENSUS_TIGER_YEAR or 2024)')
    .action(async (options: { state?: string; all?: boolean; force?: boolean; year?: string }) => {
      const { downloadTigerPlaces } = await import('../../adapters/census/tiger/download.js');
      const { ingestTigerPlaces } = await import('../../adapters/census/tiger/ingest-place.js');
      if (options.all || options.state) {
        await downloadTigerPlaces({
          stateFips: options.state,
          all: options.all,
          force: options.force,
          year: options.year,
        });
      }
      const count = await ingestTigerPlaces({ stateFips: options.state });
      printSuccess('tiger-place sync done', `${count.toLocaleString()} places ingested`);
    });

  sync
    .command('canada-csd')
    .description('Download and ingest Statistics Canada CSD municipal boundaries')
    .option('--force', 're-download even if zip exists')
    .option('--province <code>', 'limit ingest to one province (e.g. qc)')
    .option('--url <url>', 'override CANADA_CSD_DOWNLOAD_URL')
    .action(async (options: { force?: boolean; province?: string; url?: string }) => {
      const { downloadCanadaCsd } = await import('../../adapters/canada/download.js');
      const { ingestCanadaPlaces } = await import('../../adapters/canada/ingest-places.js');
      await downloadCanadaCsd({ force: options.force, url: options.url });
      const count = await ingestCanadaPlaces({ province: options.province });
      printSuccess('canada-csd sync done', `${count.toLocaleString()} places ingested`);
    });

  sync
    .command('canada-pr')
    .description('Download and ingest Statistics Canada province/territory boundaries')
    .option('--force', 're-download even if zip exists')
    .action(async (options: { force?: boolean }) => {
      const { downloadCanadaProvinces } = await import('../../adapters/canada/download-provinces.js');
      const { ingestCanadaProvinces } = await import('../../adapters/canada/ingest-provinces.js');
      await downloadCanadaProvinces({ force: options.force });
      const count = await ingestCanadaProvinces();
      printSuccess('canada-pr sync done', `${count.toLocaleString()} provinces ingested`);
    });

  addDeliverOptions(
    program
      .command('run [step]')
      .description('Alias for pipeline run')
      .option('-t, --to <number>', 'max step number', (value) => Number(value))
      .option('--fetch', 'download / regenerate ingest sources')
      .option('--download', 'alias for --fetch')
      .option('--ingest <source>', 'ingest source alias')
      .option('--stack <name>', 'compile stack alias')
      .option('--json', 'machine-readable result')
  ).action(async (step: string | undefined, options) => {
    await runPipelineCommand(step, options);
  });

  addDeliverOptions(
    program
      .command('release')
      .description('Run full pipeline through pack with push')
      .option('--fetch', 'download / regenerate ingest sources')
      .option('--download', 'alias for --fetch')
      .option('--json', 'JSON output')
  ).action(async (options: DeliverCliOptions & JsonCapable & { fetch?: boolean; download?: boolean }) => {
    const { runPipelineToStep } = await import('../pipeline/run-to-step.js');
    const result = await runPipelineToStep({
      maxStep: PIPELINE_MAX_STEP,
      ingestFetch: options.fetch || options.download,
      publish: { ...deliverContextFromOptions(options), push: true },
    });
    printJson(result as unknown as Record<string, unknown>, options.json);
  });

  return program;
}

/** Back-compat argv shims for renamed commands. */
export function normalizeArgv(args: string[]): string[] {
  if (args.length === 0) return ['--help'];

  let head = args[0];
  const rest = args.slice(1);

  // geo → globe (program was renamed; yarn script may still forward `geo`)
  if (head === 'geo') head = 'globe';

  // cdn → dist, cdn publish → deploy
  if (head === 'cdn') {
    if (rest[0] === 'publish') return ['deploy', ...rest.slice(1)];
    return ['dist', ...rest];
  }

  if (head !== 'pipeline') {
    return head === args[0] ? args : [head, ...rest];
  }

  if (rest.length === 0) return ['pipeline', '--help'];
  const sub = rest[0];
  if (sub === 'list' || sub === 'run') return [head, ...rest];
  if (sub === 'help' || sub === '-h' || sub === '--help') return ['pipeline', '--help'];
  if (sub === '--to' || sub === '-t' || /^\d+$/.test(sub)) {
    return ['pipeline', 'run', ...rest];
  }
  return [head, ...rest];
}

export async function runCli(argv: string[] = process.argv): Promise<void> {
  setPassthroughArgs(argv);
  resetStepSections();
  const args = normalizeArgv(argv.slice(2));
  await buildProgram().parseAsync(args, { from: 'user' });
}
