import { describe, expect, it } from 'vitest';
import { deliverSteps } from '../../../host/pipeline/run.js';

describe('09-announce step', () => {
  it('dry-run resolves place from lat/lng', async () => {
    const result = await deliverSteps(['announce'], {
      dryRun: true,
      lat: 33.4735,
      lng: -82.0105,
    });
    expect(result.results[0]).toMatchObject({
      ok: true,
      code: 'DOPPLER-CENSUS',
      place: expect.stringMatching(/^[0-9a-f]{15}$/i),
    });
  });

  it('dry-run supports platform bootstrap without place', async () => {
    const result = await deliverSteps(['announce'], {
      dryRun: true,
      code: 'DOPPLER-PLATFORM',
    });
    expect(result.results[0]).toMatchObject({ ok: true, code: 'DOPPLER-PLATFORM' });
  });
});
