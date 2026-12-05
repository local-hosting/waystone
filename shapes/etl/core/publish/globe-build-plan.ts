/**
 * Globe build plan — one manifest of geo layers we export in a full run.
 */

import * as fs from 'fs';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { hasUsPlacesIngest } from '../../layers/city/export-census-places.js';
import { c } from '../../src/pipeline/terminal-color.js';
import { printSectionDivider } from '../../src/pipeline/section-box.js';

export type GlobeBuildStepId =
  | 'canada-admin'
  | 'canada-places'
  | 'uk-admin'
  | 'japan-admin'
  | 'counties'
  | 'states'
  | 'cell-layers'
  | 'zips'
  | 'cities'
  | 'h3-crosswalk'
  | 'geohash-crosswalk'
  | 'dma-markets'
  | 'dma-regions'
  | 'manifest';

export type GlobeBuildStep = {
  id: GlobeBuildStepId;
  label: string;
  paths: readonly string[];
  /** omitted = always included in a full build */
  skipReason?: string;
};

export type GlobeBuildPlanInput = {
  includeUs?: boolean;
  includeCanada?: boolean;
  includeUk?: boolean;
  includeJapan?: boolean;
  includeMarkets?: boolean;
  dryRun?: boolean;
  publish?: boolean;
  partialStep?: GlobeBuildStepId | null;
};

export type GlobeBuildPlan = {
  mode: 'full' | 'partial' | 'dry-run';
  destLabel: string;
  includeMarkets: boolean;
  steps: GlobeBuildStep[];
  activeStepIds: Set<GlobeBuildStepId>;
};

const PARTIAL_STEPS: Record<string, GlobeBuildStepId | 'canada' | 'uk' | 'japan'> = {
  states: 'states',
  'cell-layers': 'cell-layers',
  cities: 'cities',
  canada: 'canada',
  uk: 'uk',
  japan: 'japan',
};

export function parseGlobePartialStep(raw: string | undefined): GlobeBuildStepId | 'canada' | 'uk' | 'japan' | null {
  if (!raw?.trim()) return null;
  const step = PARTIAL_STEPS[raw.trim().toLowerCase()];
  if (!step) {
    throw new Error(
      `unknown cdn --only step "${raw}" — use: ${Object.keys(PARTIAL_STEPS).join(', ')}`
    );
  }
  return step;
}



function ukNationSteps(): GlobeBuildStep[] {
  return [
    {
      id: 'uk-admin',
      label: 'UK constituent nation boundaries',
      paths: ['/country/gb/nation/{code}.json'],
    },
    {
      id: 'manifest',
      label: 'Package manifest, edge routes, browse indexes',
      paths: ['/index.json', '/urls.json', '/_edge/routes.json', '/country/gb/index.json'],
    },
  ];
}

function japanPrefectureSteps(): GlobeBuildStep[] {
  return [
    {
      id: 'japan-admin',
      label: 'Japan prefecture boundaries',
      paths: ['/country/jp/prefecture/{code}.json'],
    },
    {
      id: 'manifest',
      label: 'Package manifest, edge routes, browse indexes',
      paths: ['/index.json', '/urls.json', '/_edge/routes.json', '/country/jp/index.json'],
    },
  ];
}

function canadaPlaceSteps(): GlobeBuildStep[] {
  return [
    {
      id: 'canada-admin',
      label: 'Canada province and territory boundaries',
      paths: ['/country/ca/province/{code}.json', '/country/ca/territory/{code}.json'],
    },
    {
      id: 'canada-places',
      label: 'Canada census subdivision (CSD) shapes',
      paths: ['/country/ca/province/{code}/city/{slug}', '/country/ca/province/{code}/city/index.json'],
    },
    {
      id: 'manifest',
      label: 'Package manifest, edge routes, browse indexes',
      paths: ['/index.json', '/urls.json', '/_edge/routes.json', '/country/ca/index.json'],
    },
  ];
}

function manifestStep(): GlobeBuildStep {
  return {
    id: 'manifest',
    label: 'Package manifest, edge routes, browse indexes',
    paths: ['/index.json', '/urls.json', '/_edge/routes.json'],
  };
}

function allSteps(input: {
  includeMarkets: boolean;
}): GlobeBuildStep[] {
  const hasZcta = fs.existsSync(censusAdapterPaths.zctaAll);
  const hasPlaces = hasUsPlacesIngest();

  return [
    {
      id: 'counties',
      label: 'County shapes',
      paths: ['/country/us/indexes/counties.json', '/country/us/county/{fips}'],
    },
    {
      id: 'states',
      label: 'State boundaries (vertex-capped bulk + shards)',
      paths: ['/country/us/indexes/states.json', '/country/us/indexes/country.json', '/country/us/state/{code}.json'],
    },
    {
      id: 'cell-layers',
      label: 'Unified H3 cell bundles (county + dma viewport)',
      paths: ['/h3/index.json', '/h3/r{resolution}/{cellId}.json'],
    },
    {
      id: 'zips',
      label: 'ZCTA zip polygons',
      paths: ['/country/us/zip/{zip}.json'],
      skipReason: hasZcta ? undefined : 'missing ZCTA ingest (yarn ingest:us:zcta)',
    },
    {
      id: 'cities',
      label: 'Census place shapes',
      paths: ['/country/us/state/{state}/city/{slug}', '/country/us/state/{code}/city/index.json'],
      skipReason: hasPlaces ? undefined : 'missing places ingest (yarn shapes sync tiger-place --all)',
    },
    {
      id: 'h3-crosswalk',
      label: 'H3 ZIP crosswalk tiers',
      paths: ['/h3/index.json', '/h3/r{N}/{cellId}'],
    },
    {
      id: 'geohash-crosswalk',
      label: 'Geohash ZIP crosswalk tiers',
      paths: ['/gh/index.json', '/gh/p{N}/{geohash}'],
    },
    {
      id: 'dma-markets',
      label: 'Nielsen DMA per-market shapes',
      paths: ['/country/us/dma/{slug}.json'],
      skipReason: input.includeMarkets ? undefined : 'pass --markets or omit --no-markets',
    },
    {
      id: 'dma-regions',
      label: 'DMA macro-region shards + cluster index',
      paths: ['/country/us/dma/regions/index.json', '/country/us/dma/regions/{regionId}.json'],
      skipReason: input.includeMarkets ? undefined : 'pass --markets or omit --no-markets',
    },
    {
      id: 'manifest',
      label: 'Package manifest, edge routes, browse indexes',
      paths: ['/index.json', '/urls.json', '/_edge/routes.json'],
    },
  ];
}

export function buildGlobeBuildPlan(input: GlobeBuildPlanInput = {}): GlobeBuildPlan {
  const includeUs = input.includeUs ?? true;
  const includeCanada = input.includeCanada ?? false;
  const includeUk = input.includeUk ?? false;
  const includeJapan = input.includeJapan ?? false;
  const includeMarkets = (input.includeMarkets ?? true) && includeUs;
  const partialStep = input.partialStep ?? null;
  const steps = (() => {
    if (!includeUs && includeCanada && !includeUk && !includeJapan) {
      return canadaPlaceSteps();
    }
    if (!includeUs && !includeCanada && includeUk && !includeJapan) {
      return ukNationSteps();
    }
    if (!includeUs && !includeCanada && !includeUk && includeJapan) {
      return japanPrefectureSteps();
    }
    const usSteps = includeUs
      ? allSteps({ includeMarkets }).filter((step) => step.id !== 'manifest')
      : [];
    const canadaSteps = includeCanada
      ? canadaPlaceSteps().filter((step) => step.id !== 'manifest')
      : [];
    const ukSteps = includeUk ? ukNationSteps().filter((step) => step.id !== 'manifest') : [];
    const japanSteps = includeJapan
      ? japanPrefectureSteps().filter((step) => step.id !== 'manifest')
      : [];
    return [...usSteps, ...canadaSteps, ...ukSteps, ...japanSteps, manifestStep()];
  })();

  const activeStepIds = partialStep
    ? new Set<GlobeBuildStepId>([partialStep])
    : new Set(
        steps
          .filter((step) => !step.skipReason)
          .map((step) => step.id)
      );

  const mode = input.dryRun ? 'dry-run' : partialStep ? 'partial' : 'full';

  return {
    mode,
    destLabel: partialStep ? 'merge into existing build' : 'clean export → fieldwise-shapes/dist',
    includeMarkets,
    steps,
    activeStepIds,
  };
}

export function printGlobeBuildPlan(plan: GlobeBuildPlan): void {
  printSectionDivider();
  const modeLabel =
    plan.mode === 'partial'
      ? `partial (${[...plan.activeStepIds].join(', ')})`
      : plan.mode === 'dry-run'
        ? 'dry-run validate'
        : plan.steps.some((s) => s.id === 'canada-admin' || s.id === 'canada-places') &&
            !plan.steps.some((s) => s.id === 'counties')
          ? 'Canada export'
          : 'full export';
  console.log(`  ${c.cyan('build plan')}  ${modeLabel} · ${plan.destLabel}`);
  if (plan.mode === 'full' && plan.includeMarkets) {
    console.log(`  ${c.dim('markets')}    DMA shapes + cell bundles included`);
  }

  for (const step of plan.steps) {
    const active = plan.activeStepIds.has(step.id);
    const skipped = Boolean(step.skipReason) && plan.mode !== 'partial';
    const marker = skipped ? c.dim('–') : active ? c.green('→') : c.dim(' ');
    const label = skipped ? c.dim(step.label) : step.label;
    const pathHint =
      step.paths.length > 1 ? step.paths.join(', ') : step.paths[0] ?? '';
    console.log(`  ${marker} ${label.padEnd(42)} ${c.dim(pathHint)}`);
    if (skipped && step.skipReason) {
      console.log(`      ${c.dim(`skip: ${step.skipReason}`)}`);
    }
  }
  printSectionDivider();
}
