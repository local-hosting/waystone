/**
 * Entity-layer registry — sources, layers, and market schemes.
 */

export type SourceId = 'us-tiger' | 'ca-statcan';
export type LayerId = 'county' | 'state' | 'city' | 'zip' | 'market' | 'cell' | 'province';
export type MarketSchemeId = 'dma';

export type MarketScheme = {
  id: MarketSchemeId;
  country: 'us';
  provider: 'nielsen';
  label: string;
  reference: string;
  derive: 'dissolve';
  memberLayer: 'county';
};

export type Source = {
  id: SourceId;
  label: string;
  legacyAdapterId: 'census' | 'canada';
  build: () => Promise<void> | void;
  verify: () => Promise<void> | void;
};

export type Layer = {
  id: LayerId;
  label: string;
  sources: SourceId[];
  schemes?: MarketScheme[];
  needsCrosswalk?: boolean;
  publish: () => Promise<void> | void;
  verify: () => Promise<void> | void;
};

export const DMA_SCHEME: MarketScheme = {
  id: 'dma',
  country: 'us',
  provider: 'nielsen',
  label: 'Designated Market Area',
  reference: 'etl/layers/market/schemes/dma/reference/county-to-dma.json',
  derive: 'dissolve',
  memberLayer: 'county',
};

export const SOURCES: Source[] = [
  { id: 'us-tiger', label: 'US TIGER/Line', legacyAdapterId: 'census', build: async () => {}, verify: async () => {} },
  { id: 'ca-statcan', label: 'Canada StatCan boundaries', legacyAdapterId: 'canada', build: async () => {}, verify: async () => {} },
];

export const LAYERS: Layer[] = [
  { id: 'county', label: 'County', sources: ['us-tiger'], publish: async () => {}, verify: async () => {} },
  { id: 'state', label: 'State', sources: ['us-tiger'], publish: async () => {}, verify: async () => {} },
  { id: 'city', label: 'City / place', sources: ['us-tiger', 'ca-statcan'], publish: async () => {}, verify: async () => {} },
  { id: 'zip', label: 'ZIP / ZCTA', sources: ['us-tiger'], needsCrosswalk: true, publish: async () => {}, verify: async () => {} },
  { id: 'market', label: 'Market', sources: ['us-tiger'], schemes: [DMA_SCHEME], publish: async () => {}, verify: async () => {} },
  { id: 'cell', label: 'H3 / geohash cell', sources: ['us-tiger'], needsCrosswalk: true, publish: async () => {}, verify: async () => {} },
  { id: 'province', label: 'Province', sources: ['ca-statcan'], publish: async () => {}, verify: async () => {} },
];

export function getSource(sourceId: SourceId): Source {
  const source = SOURCES.find((entry) => entry.id === sourceId);
  if (!source) {
    throw new Error(`registry: unknown source "${sourceId}" — known: ${SOURCES.map((s) => s.id).join(', ')}`);
  }
  return source;
}

export function getLayer(layerId: LayerId): Layer {
  const layer = LAYERS.find((entry) => entry.id === layerId);
  if (!layer) {
    throw new Error(`registry: unknown layer "${layerId}" — known: ${LAYERS.map((l) => l.id).join(', ')}`);
  }
  return layer;
}

export function printRegistryGraph(): void {
  for (const source of SOURCES) console.log(`source ${source.id} (${source.label})`);
  for (const layer of LAYERS) {
    const schemes = layer.schemes?.map((s) => s.id).join(', ') ?? '';
    const crosswalk = layer.needsCrosswalk ? ' +crosswalk' : '';
    const suffix = schemes ? ` [${schemes}]` : '';
    console.log(`  layer ${layer.id} <- ${layer.sources.join(', ')}${suffix}${crosswalk}`);
  }
}
