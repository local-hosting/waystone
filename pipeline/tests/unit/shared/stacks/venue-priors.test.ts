import { describe, expect, it } from 'vitest';
import {
  archiveLockerLearnings,
  bootstrapLockerFromPriors,
  type H3PriorStore,
  type VenueOperationalPrior,
} from '../../../../host/stacks/venue-priors/archive-priors.js';

describe('venue priors', () => {
  it('archives and bootstraps priors', async () => {
    const priors: VenueOperationalPrior[] = [];
    const store: H3PriorStore = {
      writePrior: async (p) => { priors.push(p); },
      readPriors: async (h3, res) => priors.filter((p) => p.h3Index === h3 && p.resolution === res),
    };
    await archiveLockerLearnings(store, {
      h3Index: '8a2a1072b59ffff',
      resolution: 10,
      lockerId: 'l1',
      throughputP50: 120,
    });
    const boot = await bootstrapLockerFromPriors(store, '8a2a1072b59ffff', 10);
    expect(boot?.throughputP50).toBe(120);
  });
});
