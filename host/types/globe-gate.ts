/** Globe GeoJSON verification gate results. */

export type GlobeShapeKind =
  | 'counties'
  | 'states'
  | 'state-shard'
  | 'market'
  | 'cell-crosswalk';

export type GlobeGeoJsonGateError = {
  path: string;
  kind: GlobeShapeKind;
  message: string;
};

export type GlobeGeoJsonGateResult = {
  ok: boolean;
  checked: number;
  errors: GlobeGeoJsonGateError[];
};
