import { expandH3CellId, h3ToPolygon } from '@local-hosting/waystone/h3';
import { geohashToPolygon } from '@local-hosting/waystone/core/geohash';

export type H3CrosswalkShardV1 = {
  version: 1 | 2;
  resolution: number;
  cellId: string;
  zips: string[];
};


export type GeohashCrosswalkShardV1 = {
  version: 1;
  precision: number;
  geohash: string;
  zips: string[];
};

export type CellLayerBundleV1 = {
  version: 1;
  cellId: string;
  resolution: number;
  layers: Partial<Record<'county' | 'dma', GeoJSON.FeatureCollection>>;
};

function isCrosswalkShardVersion(raw: Record<string, unknown>): boolean {
  return raw.version === 1 || raw.version === 2;
}

function isH3CrosswalkShard(raw: Record<string, unknown>): boolean {
  return (
    isCrosswalkShardVersion(raw) &&
    typeof raw.cellId === 'string' &&
    typeof raw.resolution === 'number' &&
    Array.isArray(raw.zips)
  );
}


function isGeohashCrosswalkShard(raw: Record<string, unknown>): boolean {
  return (
    isCrosswalkShardVersion(raw) &&
    typeof raw.geohash === 'string' &&
    typeof raw.precision === 'number' &&
    Array.isArray(raw.zips)
  );
}

function isCellLayerBundle(raw: Record<string, unknown>): boolean {
  return (
    isCrosswalkShardVersion(raw) &&
    typeof raw.cellId === 'string' &&
    typeof raw.resolution === 'number' &&
    raw.layers != null &&
    typeof raw.layers === 'object'
  );
}

function isFeatureCollection(value: unknown): value is GeoJSON.FeatureCollection {
  return (
    !!value &&
    typeof value === 'object' &&
    (value as GeoJSON.FeatureCollection).type === 'FeatureCollection' &&
    Array.isArray((value as GeoJSON.FeatureCollection).features)
  );
}

/** v2 tier shards store county/dma collections at the top level (no `layers` wrapper). */
function isV2CellGeometryShard(raw: Record<string, unknown>): boolean {
  return (
    raw.version === 2 &&
    typeof raw.cellId === 'string' &&
    typeof raw.resolution === 'number' &&
    !Array.isArray(raw.zips) &&
    (isFeatureCollection(raw.county) || isFeatureCollection(raw.dma))
  );
}

function featuresFromCollections(
  collections: Array<GeoJSON.FeatureCollection | undefined>
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  for (const collection of collections) {
    if (!collection?.features?.length) continue;
    for (const feature of collection.features) {
      if (feature?.type === 'Feature') features.push(feature);
    }
  }
  return features;
}

function h3CrosswalkFeatures(shard: H3CrosswalkShardV1): GeoJSON.Feature[] {
  const geometry = h3ToPolygon(expandH3CellId(shard.cellId));
  if (!geometry) {
    throw new Error(`Invalid H3 cell id: ${shard.cellId}`);
  }
  const zips = shard.zips ?? [];
  return [
    {
      type: 'Feature',
      geometry,
      properties: {
        cellId: shard.cellId,
        resolution: shard.resolution,
        zipCount: zips.length,
        zips: zips.join(', '),
      },
    },
  ];
}


function geohashCrosswalkFeatures(shard: GeohashCrosswalkShardV1): GeoJSON.Feature[] {
  const geometry = geohashToPolygon(shard.geohash);
  if (!geometry) {
    throw new Error(`Invalid geohash: ${shard.geohash}`);
  }
  const zips = shard.zips ?? [];
  return [
    {
      type: 'Feature',
      geometry,
      properties: {
        geohash: shard.geohash,
        precision: shard.precision,
        zipCount: zips.length,
        zips: zips.join(', '),
      },
    },
  ];
}

function cellLayerBundleFeatures(bundle: CellLayerBundleV1): GeoJSON.Feature[] {
  return featuresFromCollections(Object.values(bundle.layers));
}

function v2CellGeometryShardFeatures(raw: Record<string, unknown>): GeoJSON.Feature[] {
  return featuresFromCollections([
    isFeatureCollection(raw.county) ? raw.county : undefined,
    isFeatureCollection(raw.dma) ? raw.dma : undefined,
  ]);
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

  if (isV2CellGeometryShard(value)) {
    const features = v2CellGeometryShardFeatures(value);
    if (features.length > 0) return features;
    throw new Error('Cell bundle has no layer features');
  }

  if (isH3CrosswalkShard(value)) {
    return h3CrosswalkFeatures(value as H3CrosswalkShardV1);
  }

  if (isGeohashCrosswalkShard(value)) {
    return geohashCrosswalkFeatures(value as GeohashCrosswalkShardV1);
  }

  if (value.type === 'FeatureCollection' && Array.isArray(value.features)) {
    return value.features.filter(
      (feature): feature is GeoJSON.Feature =>
        !!feature && typeof feature === 'object' && (feature as GeoJSON.Feature).type === 'Feature'
    );
  }

  if (value.type === 'Feature') {
    return [value as unknown as GeoJSON.Feature];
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
        geometry: value as unknown as GeoJSON.Geometry,
        properties: {},
      },
    ];
  }

  throw new Error('Unsupported shape JSON format');
}


export type ShapeDocumentJsonPanelKind = 'geojson' | 'crosswalk' | 'catalog';

export function shapeDocumentJsonPanelLabel(kind: ShapeDocumentJsonPanelKind): string {
  switch (kind) {
    case 'crosswalk':
      return 'Crosswalk JSON';
    case 'catalog':
      return 'Catalog JSON';
    case 'geojson':
      return 'GeoJSON';
    default: {
      const neverKind: never = kind;
      return neverKind;
    }
  }
}

/** Panel shows derived GeoJSON for crosswalk shards; raw crosswalk remains on the raw link. */
export function shapeDocumentJsonPanelContent(
  raw: unknown,
  features: GeoJSON.Feature[]
): { kind: ShapeDocumentJsonPanelKind; display: unknown } {
  if (raw && typeof raw === 'object') {
    const doc = raw as Record<string, unknown>;
    if (isH3CrosswalkShard(doc) || isGeohashCrosswalkShard(doc)) {
      return {
        kind: 'geojson',
        display:
          features.length === 1
            ? features[0]
            : { type: 'FeatureCollection', features },
      };
    }
  }
  return { kind: 'geojson', display: raw };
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
    if (isGeohashCrosswalkShard(doc)) {
      const shard = doc as GeohashCrosswalkShardV1;
      return `Geohash p${shard.precision} ${shard.geohash} (${shard.zips.length} ZIPs)`;
    }
    if (isCellLayerBundle(doc)) {
      const bundle = doc as CellLayerBundleV1;
      const layerKeys = Object.keys(bundle.layers).filter(
        (key) => bundle.layers[key as 'county' | 'dma']?.features?.length
      );
      return `Cell ${bundle.cellId} · r${bundle.resolution}${layerKeys.length ? ` · ${layerKeys.join(', ')}` : ''}`;
    }
    if (isV2CellGeometryShard(doc)) {
      const layerKeys = (['county', 'dma'] as const).filter((key) => {
        const collection = doc[key];
        return isFeatureCollection(collection) && collection.features.length > 0;
      });
      const cellId = String(doc.cellId);
      const resolution = Number(doc.resolution);
      return `Cell ${cellId} · r${resolution}${layerKeys.length ? ` · ${layerKeys.join(', ')}` : ''}`;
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
  if (parent?.startsWith('p') && last) return `Geohash ${parent} ${last.replace(/\.json$/, '')}`;

  return last.replace(/\.json$/, '') || src;
}
