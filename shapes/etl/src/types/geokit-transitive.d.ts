declare module 'latlon-geohash';

declare module 'topojson-client' {
  export function feature(topology: unknown, object: unknown): unknown;
  export function merge(topology: unknown, objects: unknown): unknown;
  export function mesh(topology: unknown, object: unknown, filter?: unknown): unknown;
  export function neighbors(objects: unknown): number[][];
}

declare module 'topojson-server' {
  export function topology(objects: unknown, ...args: unknown[]): unknown;
}

declare module 'topojson-simplify' {
  export function presimplify(topology: unknown): unknown;
  export function simplify(topology: unknown, ...args: unknown[]): unknown;
  export function planarTriangleArea(triangle: unknown): number;
}

declare module 'topojson-specification' {
  export type Properties = Record<string, unknown>;
  export type Polygon = { type: 'Polygon'; arcs: number[][]; properties?: Properties };
  export type MultiPolygon = { type: 'MultiPolygon'; arcs: number[][][]; properties?: Properties };

  export type GeometryObject<P extends Record<string, unknown> = Record<string, unknown>> = {
    type: string;
  } & P;

  export interface GeometryCollection<G extends GeometryObject = GeometryObject> {
    type: 'GeometryCollection';
    geometries: G[];
  }

  export interface Topology<
    T extends Record<string, GeometryObject | GeometryCollection> = Record<string, GeometryObject>,
  > {
    type: 'Topology';
    objects: T;
    arcs: number[][][];
    bbox?: [number, number, number, number];
    transform?: { scale: [number, number]; translate: [number, number] };
  }
}
