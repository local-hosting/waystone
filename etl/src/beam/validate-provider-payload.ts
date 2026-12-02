/**
 * Provider beam validation before ledger write (R-P5).
 */

import { validateBeamPayload } from '@fieldwisehq/venue-platform/beam';
import type { VodsTypeId } from '@fieldwisehq/venue-platform';

export { validateBeamPayload };

export function validateProviderBeam(input: {
  vodsType: VodsTypeId;
  payload: unknown;
  visibility: 'public' | 'private';
  previousVisibility?: 'public' | 'private';
  visibilityConfirmed?: boolean;
  provider: string;
  packageId: string;
}) {
  return validateBeamPayload(input);
}
