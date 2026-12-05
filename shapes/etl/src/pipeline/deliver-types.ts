/**
 * Deliver-phase step ids — implemented in fieldwise-feeds, not fieldwise-shapes.
 */

export type DeliverStepId = 'publish' | 'announce' | 'pack';

export { DELIVER_STEP_ORDER } from './order.js';

/** Minimal context retained for pipeline runner compatibility. */
export type PublishContext = {
  dryRun?: boolean;
};

export type PublishStepRunner = (ctx: PublishContext) => Promise<unknown>;
