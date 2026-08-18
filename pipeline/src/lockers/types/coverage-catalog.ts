/** FCC coverage catalog + DMA bundle payloads before Trustbase publish. */

export type CoverageZipMetrics = {
  penetration?: Record<string, unknown>;
  households?: Record<string, unknown>;
  providerShare?: Record<string, unknown>;
  internetType?: Record<string, unknown>;
};

export type CoverageDmaPayloadV1 = {
  dmaSlug: string;
  resolution: number;
  cells: string[];
  byZip: Record<string, CoverageZipMetrics>;
};

export interface CoverageCatalogV1 {
  packageId: 'coverage-conus';
  version: number;
  vintage: string;
  description: string;
  dependsOn: ['demographics-conus', 'us-geo-index'];
  deliveryUnit: 'dma';
  lockerKeys: {
    catalog: string;
    market: string;
  };
  markets: Record<string, number>;
  marketCells: Record<string, string[]>;
  marketCount: number;
  zipCount: number;
}
