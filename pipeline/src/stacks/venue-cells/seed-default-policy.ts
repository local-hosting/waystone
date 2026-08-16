import type { CellOwnerPolicy } from '@doppler-group/venue-platform';

export function defaultCellPolicy(h3Index: string, resolution: number): CellOwnerPolicy {
  return {
    h3: { h3Index, resolution },
    cellOwnerTenantId: '',
    allowLockerRegistration: true,
    publicMcpSurface: ['queue', 'wayfinding', 'capacity', 'connectivity', 'shelter'],
    updatedAt: new Date().toISOString(),
  };
}

export function cellPolicyKey(h3Index: string, resolution: number): string {
  return `cell.policy.${h3Index}@r${resolution}`;
}
