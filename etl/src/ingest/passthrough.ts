import type { IngestContext } from './types.js';

export function passthroughFlags(ctx: IngestContext): Set<string> {
  return new Set(ctx.passthrough ?? []);
}
