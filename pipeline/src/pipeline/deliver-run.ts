import { DELIVER_STEP_ORDER, type DeliverStepId, type PublishContext } from './deliver-types.js';

export async function runDeliverStep(
  stepId: DeliverStepId,
  ctx: PublishContext
): Promise<unknown> {
  switch (stepId) {
    case 'publish':
      return (await import('../publish/index.js')).runPublish(ctx);
    case 'announce':
      return (await import('../announce/index.js')).runAnnounce(ctx);
    case 'pack':
      return (await import('../pack/index.js')).runPack(ctx);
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
