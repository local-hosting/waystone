declare module '@fieldwisehq/venue-platform' {
  export type VodsTypeId = string;
}

declare module '@fieldwisehq/venue-platform/beam' {
  import type { VodsTypeId } from '@fieldwisehq/venue-platform';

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
