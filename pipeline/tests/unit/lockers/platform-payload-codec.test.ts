import { describe, expect, it } from 'vitest';
import {
  decodePlatformPayloadEnvelope,
  encodePlatformPayloadEnvelope,
  isPlatformLockerEnvelope,
} from '../../../host/lockers/platform-payload-codec.js';

describe('platform-payload-codec', () => {
  it('round-trips gzip json migration state attrs', () => {
    const payload = {
      state: 'ky',
      vintage: 'migration-2024',
      counties: {
        '21111': {
          fips: '21111',
          dmaSlug: 'louisville',
          migrationScore: 0.9,
          pop: 1000,
          rate: 0.1,
          inbound: 100,
        },
      },
    };
    const envelope = encodePlatformPayloadEnvelope({
      format: 'json',
      regionId: 'ky',
      payload,
    });
    expect(isPlatformLockerEnvelope(envelope)).toBe(true);
    expect(envelope.recordCount).toBe(1);
    const decoded = decodePlatformPayloadEnvelope(envelope);
    expect(decoded).toEqual(payload);
  });
});
