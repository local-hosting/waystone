/** @deprecated Use PlatformLockerEnvelopeV1 — kept for census call sites. */

import type { PlatformLockerEnvelopeV1 } from './platform-locker-envelope.js';

export type DemographicsLockerEnvelopeV1 = PlatformLockerEnvelopeV1 & {
  /** @deprecated */ state?: string;
  /** @deprecated */ zipCount?: number;
};

export const DEMOGRAPHICS_SCHEMA_VERSION = 1;
