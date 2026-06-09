/** Globe CDN GeoJSON verification gate results. */

export type GlobeCdnShapeKind =
  | 'counties'
  | 'states'
  | 'state-shard'
  | 'market'
  | 'cell-crosswalk';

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
