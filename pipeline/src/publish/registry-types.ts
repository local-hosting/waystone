/**
 * Vortex Registry package metadata — thin index entries (blobs stay on Rally).
 */

export type RegistryTopologyResolve = 'vortex-place' | 'catalog-region';

export type RegistryTopologyV1 = {
  kind: 'catalog' | 'sharded';
  resolve: RegistryTopologyResolve;
  catalogAlias: string;
  shardPattern?: string;
  gatewayUrl?: string;
};

export type RegistryPackageV1 = {
  packageId: string;
  lockerDid: string;
  lockerAlias: string;
  visibility: 'public' | 'private';
  description?: string;
  vintage?: string;
  topology: RegistryTopologyV1;
};

export type RegistryIngestBody = {
  packages: RegistryPackageV1[];
  tenantDid?: string;
};

export type RegistryResolveInstance = {
  alias: string;
  did?: string;
};

export type RegistryResolvePlan = {
  packageId: string;
  lockerDid?: string;
  catalogAlias?: string;
  gatewayUrl?: string;
  instances: RegistryResolveInstance[];
};
