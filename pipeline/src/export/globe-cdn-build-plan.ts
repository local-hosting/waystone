/**
 * Globe CDN build plan — one manifest of geo layers we export in a full run.
 */

import * as fs from 'fs';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { c } from '../pipeline/terminal-color.js';
import { printSectionDivider } from '../pipeline/section-box.js';

export type GlobeCdnBuildStepId =
  | 'canada-places'
  | 'counties'
  | 'states'
  | 'cell-layers'
  | 'zips'
  | 'cities'
  | 'venues'
  | 'cell-crosswalk'
  | 'dma-markets'
  | 'dma-regions'
  | 'manifest';

export type GlobeCdnBuildStep = {
  id: GlobeCdnBuildStepId;
  label: string;
  paths: readonly string[];
  /** omitted = always included in a full build */
  skipReason?: string;
};

export type GlobeCdnBuildPlanInput = {
  includeUs?: boolean;
  includeCanada?: boolean;
  includeMarkets?: boolean;
  includeVenues?: boolean;
  dryRun?: boolean;
  publish?: boolean;
  partialStep?: GlobeCdnBuildStepId | null;
};

export type GlobeCdnBuildPlan = {
  mode: 'full' | 'partial' | 'dry-run';
  destLabel: string;
  includeMarkets: boolean;
  steps: GlobeCdnBuildStep[];
  activeStepIds: Set<GlobeCdnBuildStepId>;
};

const PARTIAL_STEPS: Record<string, GlobeCdnBuildStepId> = {
  states: 'states',
  'cell-layers': 'cell-layers',
};

export function parseGlobeCdnPartialStep(raw: string | undefined): GlobeCdnBuildStepId | null {
  if (!raw?.trim()) return null;
  const step = PARTIAL_STEPS[raw.trim().toLowerCase()];
  if (!step) {
    throw new Error(
      `unknown cdn --only step "${raw}" — use: ${Object.keys(PARTIAL_STEPS).join(', ')}`
    );
  }
  return step;
}


function canadaPlaceSteps(): GlobeCdnBuildStep[] {
  return [
    {
      id: 'canada-places',
      label: 'Canada CSD municipal boundaries',
      paths: ['/ca/place/{province}/{slug}', '/ca/city/index.json'],
    },
    {
      id: 'manifest',
      label: 'Package manifest, edge routes, browse indexes',
      paths: ['/index.json', '/urls.json', '/_edge/routes.json', '/ca/index.json'],
    },
  ];
}

function manifestStep(): GlobeCdnBuildStep {
  return {
    id: 'manifest',
    label: 'Package manifest, edge routes, browse indexes',
    paths: ['/index.json', '/urls.json', '/_edge/routes.json'],
  };
}

function allSteps(input: {
  includeMarkets: boolean;
  includeVenues: boolean;
}): GlobeCdnBuildStep[] {
  const hasZcta = fs.existsSync(censusAdapterPaths.zctaAll);
  const hasPlaces = fs.existsSync(censusAdapterPaths.places);

  return [
    {
      id: 'counties',
      label: 'County shapes',
      paths: ['/us/indexes/counties.json', '/us/county/{fips}'],
    },
    {
      id: 'states',
      label: 'State boundaries (vertex-capped bulk + shards)',
      paths: ['/us/indexes/states.json', '/us/state/{code}.json'],
    },
    {
      id: 'cell-layers',
      label: 'Unified H3 cell bundles (county + dma viewport)',
      paths: ['/cell/layers/index.json', '/cell/{cellId}.json'],
    },
    {
      id: 'zips',
      label: 'ZCTA zip polygons',
      paths: ['/us/zip/{zip}.json'],
      skipReason: hasZcta ? undefined : 'missing ZCTA ingest (yarn ingest:us:zcta)',
    },
    {
      id: 'cities',
      label: 'Census place shapes',
      paths: ['/us/place/{state}/{slug}', '/us/state/{code}/cities-index.json'],
      skipReason: hasPlaces ? undefined : 'missing places ingest (yarn ingest:us:places)',
    },
    {
      id: 'venues',
      label: 'Venue geopoint indexes',
      paths: ['/us/venues/{brand}/index.json'],
      skipReason: input.includeVenues ? undefined : 'venues export disabled',
    },
    {
      id: 'cell-crosswalk',
      label: 'H3 ZIP crosswalk tiers',
      paths: ['/cell/index.json', '/cell/r{N}/{cellId}'],
    },
    {
      id: 'dma-markets',
      label: 'Nielsen DMA per-market shapes',
      paths: ['/markets/dma/{slug}.json'],
      skipReason: input.includeMarkets ? undefined : 'pass --markets or omit --no-markets',
    },
    {
      id: 'dma-regions',
      label: 'DMA macro-region shards + cluster index',
      paths: ['/markets/dma/regions/index.json', '/markets/dma/regions/{regionId}.json'],
      skipReason: input.includeMarkets ? undefined : 'pass --markets or omit --no-markets',
    },
    {
      id: 'manifest',
      label: 'Package manifest, edge routes, browse indexes',
      paths: ['/index.json', '/urls.json', '/_edge/routes.json'],
    },
  ];
}

export function buildGlobeCdnBuildPlan(input: GlobeCdnBuildPlanInput = {}): GlobeCdnBuildPlan {
  const includeUs = input.includeUs ?? true;
  const includeCanada = input.includeCanada ?? false;
  const includeMarkets = (input.includeMarkets ?? true) && includeUs;
  const includeVenues = input.includeVenues ?? false;
  const partialStep = input.partialStep ?? null;
  const steps = (() => {
    if (!includeUs && includeCanada) {
      return canadaPlaceSteps();
    }
    const usSteps = includeUs
      ? allSteps({ includeMarkets, includeVenues }).filter((step) => step.id !== 'manifest')
      : [];
    const canadaSteps = includeCanada
      ? canadaPlaceSteps().filter((step) => step.id !== 'manifest')
      : [];
    return [...usSteps, ...canadaSteps, manifestStep()];
  })();

  const activeStepIds = partialStep
    ? new Set<GlobeCdnBuildStepId>([partialStep])
    : new Set(
        steps
          .filter((step) => !step.skipReason)
          .map((step) => step.id)
      );

  const mode = input.dryRun ? 'dry-run' : partialStep ? 'partial' : 'full';

  return {
    mode,
    destLabel: partialStep ? 'merge into existing build' : 'clean export → globe-static/dist',
    includeMarkets,
    steps,
    activeStepIds,
  };
}

export function printGlobeCdnBuildPlan(plan: GlobeCdnBuildPlan): void {
  printSectionDivider();
  const modeLabel =
    plan.mode === 'partial'
      ? `partial (${[...plan.activeStepIds].join(', ')})`
      : plan.mode === 'dry-run'
        ? 'dry-run validate'
        : plan.steps.some((s) => s.id === 'canada-places') && !plan.steps.some((s) => s.id === 'counties')
          ? 'Canada places export'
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
    const pathHint = step.paths[0] ?? '';
    console.log(`  ${marker} ${label.padEnd(42)} ${c.dim(pathHint)}`);
    if (skipped && step.skipReason) {
      console.log(`      ${c.dim(`skip: ${step.skipReason}`)}`);
    }
  }
  printSectionDivider();
}
