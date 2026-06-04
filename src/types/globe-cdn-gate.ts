/** Globe CDN GeoJSON verification gate results. */

export type GlobeCdnShapeKind = 'counties' | 'market';

export type GlobeCdnGeoJsonGateError = {
  path: string;
  kind: GlobeCdnShapeKind;
  message: string;
};

export type GlobeCdnGeoJsonGateResult = {
  ok: boolean;
  checked: number;
  errors: GlobeCdnGeoJsonGateError[];
};
