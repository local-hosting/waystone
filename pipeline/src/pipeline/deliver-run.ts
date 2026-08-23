import { DELIVER_STEP_ORDER, type DeliverStepId, type PublishContext } from './deliver-types.js';

const LOCKER_PUBLISH_MESSAGE =
  'Locker publish moved to @doppler-group/fieldwise-feeds — run `yarn lockers` in fieldwise-feeds.';

export async function runDeliverStep(
  stepId: DeliverStepId,
  _ctx: PublishContext
): Promise<unknown> {
  switch (stepId) {
    case 'publish':
    case 'announce':
    case 'pack':
      throw new Error(`${LOCKER_PUBLISH_MESSAGE} (step: ${stepId})`);
    default: {
      const _exhaustive: never = stepId;
      throw new Error(`Unknown deliver step: ${_exhaustive}`);
    }
  }
}

export function listDeliverSteps(): DeliverStepId[] {
  return [...DELIVER_STEP_ORDER];
}

export * from './deliver-types.js';
