/**
 * k-anonymized aggregate publication (R-C15–R-C18).
 */

import { evaluateAggregatePublication } from '@doppler-group/venue-platform';
import type { VodsTypeId } from '@doppler-group/venue-platform';

export const K_MINIMUM_BY_VODS_TYPE: Record<VodsTypeId, number> = {
  queue: 5,
  wayfinding: 3,
  capacity: 5,
  connectivity: 8,
  shelter: 3,
  pos: 999,
  staffing: 999,
  security: 999,
};

export function publishDistrictAggregate(input: {
  vodsType: VodsTypeId;
  contributorLockerIds: string[];
  regionH3Index: string;
  resolution: number;
}) {
  return evaluateAggregatePublication({
    vodsType: input.vodsType,
    contributorLockerIds: input.contributorLockerIds,
    kMinimum: K_MINIMUM_BY_VODS_TYPE[input.vodsType],
    regionH3: { h3Index: input.regionH3Index, resolution: input.resolution },
  });
}
