import { expandH3CellId, h3ToPolygon } from '@geokit/core/h3';

export type H3CrosswalkShardV1 = {
  version: 1;
  resolution: number;
  cellId: string;
  zips: string[];
};

export type CellLayerBundleV1 = {
  version: 1;
  cellId: string;
  resolution: number;
  layers: Partial<Record<'county' | 'dma', GeoJSON.FeatureCollection>>;
};

function isH3CrosswalkShard(raw: Record<string, unknown>): boolean {
  return (
    raw.version === 1 &&
    typeof raw.cellId === 'string' &&
    typeof raw.resolution === 'number' &&
    Array.isArray(raw.zips)
  );
}

function isCellLayerBundle(raw: Record<string, unknown>): boolean {
  return (
    raw.version === 1 &&
    typeof raw.cellId === 'string' &&
    typeof raw.resolution === 'number' &&
    raw.layers != null &&
    typeof raw.layers === 'object'
  );
}

function h3CrosswalkFeatures(shard: H3CrosswalkShardV1): GeoJSON.Feature[] {
  const geometry = h3ToPolygon(expandH3CellId(shard.cellId));
  if (!geometry) {
    throw new Error(`Invalid H3 cell id: ${shard.cellId}`);
  }
  return [
    {
      type: 'Feature',
      geometry,
      properties: {
        cellId: shard.cellId,
        resolution: shard.resolution,
        zipCount: shard.zips.length,
        zips: shard.zips.join(', '),
      },
    },
  ];
}

function cellLayerBundleFeatures(bundle: CellLayerBundleV1): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  for (const collection of Object.values(bundle.layers)) {
    if (!collection?.features?.length) continue;
    for (const feature of collection.features) {
      if (feature?.type === 'Feature') features.push(feature);
    }
  }
  return features;
}

export function toGeoJsonFeatures(raw: unknown): GeoJSON.Feature[] {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Shape response is not JSON');
  }

  const value = raw as Record<string, unknown>;

  if (isCellLayerBundle(value)) {
    const features = cellLayerBundleFeatures(value as CellLayerBundleV1);
    if (features.length > 0) return features;
    throw new Error('Cell bundle has no layer features');
  }

  if (isH3CrosswalkShard(value)) {
    return h3CrosswalkFeatures(value as H3CrosswalkShardV1);
  }

  if (value.type === 'FeatureCollection' && Array.isArray(value.features)) {
    return value.features.filter(
      (feature): feature is GeoJSON.Feature =>
        !!feature && typeof feature === 'object' && (feature as GeoJSON.Feature).type === 'Feature'
    );
  }

  if (value.type === 'Feature') {
    return [value as GeoJSON.Feature];
  }

  if (value.geometry && typeof value.geometry === 'object') {
    const market = value as { slug?: string; name?: string; geometry?: GeoJSON.Geometry };
    return [
      {
        type: 'Feature',
        geometry: market.geometry as GeoJSON.Geometry,
        properties: {
          slug: market.slug,
          name: market.name,
        },
      },
    ];
  }

  if (value.type && value.coordinates) {
    return [
      {
        type: 'Feature',
        geometry: value as GeoJSON.Geometry,
        properties: {},
      },
    ];
  }

  throw new Error('Unsupported shape JSON format');
}

export function shapeDocumentLabel(
  src: string,
  raw: unknown,
  features: GeoJSON.Feature[]
): string {
  if (raw && typeof raw === 'object') {
    const doc = raw as Record<string, unknown>;
    if (isH3CrosswalkShard(doc)) {
      const shard = doc as H3CrosswalkShardV1;
      return `H3 r${shard.resolution} ${shard.cellId} (${shard.zips.length} ZIPs)`;
    }
    if (isCellLayerBundle(doc)) {
      const bundle = doc as CellLayerBundleV1;
      const layerKeys = Object.keys(bundle.layers).filter(
        (key) => bundle.layers[key as 'county' | 'dma']?.features?.length
      );
      return `Cell ${bundle.cellId} · r${bundle.resolution}${layerKeys.length ? ` · ${layerKeys.join(', ')}` : ''}`;
    }
    const name = (doc as { name?: string }).name;
    if (typeof name === 'string' && name.trim()) return name.trim();
  }

  const props = features[0]?.properties;
  const zip = props?.zip;
  if (typeof zip === 'string' && zip.trim()) return zip.trim();

  const segments = src.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  const parent = segments[segments.length - 2];
  if (parent?.startsWith('r') && last) return `H3 ${parent} ${last.replace(/\.json$/, '')}`;

  return last.replace(/\.json$/, '') || src;
}
