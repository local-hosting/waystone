/**
 * Write aggregate operational priors to H3 layer on locker archive (R-S3, R-S4).
 */

export type VenueOperationalPrior = {
  h3Index: string;
  resolution: number;
  archivedLockerId: string;
  throughputP50?: number;
  throughputP95?: number;
  demandCurve?: number[];
  archivedAt: string;
};

export type H3PriorStore = {
  writePrior(prior: VenueOperationalPrior): Promise<void>;
  readPriors(h3Index: string, resolution: number): Promise<VenueOperationalPrior[]>;
};

export async function archiveLockerLearnings(
  store: H3PriorStore,
  input: {
    h3Index: string;
    resolution: number;
    lockerId: string;
    throughputP50?: number;
    throughputP95?: number;
    demandCurve?: number[];
  }
): Promise<VenueOperationalPrior> {
  const prior: VenueOperationalPrior = {
    h3Index: input.h3Index,
    resolution: input.resolution,
    archivedLockerId: input.lockerId,
    throughputP50: input.throughputP50,
    throughputP95: input.throughputP95,
    demandCurve: input.demandCurve,
    archivedAt: new Date().toISOString(),
  };
  await store.writePrior(prior);
  return prior;
}

export async function bootstrapLockerFromPriors(
  store: H3PriorStore,
  h3Index: string,
  resolution: number
): Promise<VenueOperationalPrior | null> {
  const priors = await store.readPriors(h3Index, resolution);
  if (!priors.length) return null;
  return priors.sort((a, b) => b.archivedAt.localeCompare(a.archivedAt))[0];
}
