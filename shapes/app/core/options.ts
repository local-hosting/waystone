import type { ShapesCdnFetchOptions } from './fetch.js';

export type CreateShapesCdnOptionsInput = {
  baseUrl?: string;
  init?: RequestInit;
};

export function createShapesCdnOptions(input?: CreateShapesCdnOptionsInput): ShapesCdnFetchOptions {
  return {
    baseUrl: input?.baseUrl,
    init: input?.init,
  };
}
