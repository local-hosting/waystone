declare module '@doppler-group/venue-platform' {
  export type VodsTypeId = string;
}

declare module '@doppler-group/venue-platform/beam' {
  import type { VodsTypeId } from '@doppler-group/venue-platform';

  export function validateBeamPayload(input: {
    vodsType: VodsTypeId;
    payload: unknown;
    visibility: 'public' | 'private';
    previousVisibility?: 'public' | 'private';
    visibilityConfirmed?: boolean;
    provider: string;
    packageId: string;
  }): { ok: boolean; errors?: string[] };
}
