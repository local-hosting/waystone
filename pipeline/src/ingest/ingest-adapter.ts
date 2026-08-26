import type { IngestContext, IngestSourceId } from '../types/ingest-adapter.js';
import type { AdapterPhase, AdapterPhaseContext } from '../types/adapter-lifecycle.js';
import type { AdapterWorkspace } from '../adapters/types.js';
import { stepLog } from '../pipeline/log.js';

/** Pluggable ingest source — colocated data/staging under `adapters/{id}/`. */
export abstract class IngestSourceAdapter {
  abstract readonly id: IngestSourceId;
  abstract readonly description: string;
  abstract readonly paths: AdapterWorkspace;
  readonly defaultIngest: boolean = true;

  abstract run(ctx: IngestContext): void | Promise<void>;

  ingest(ctx: IngestContext): void | Promise<void> {
    return this.run(ctx);
  }

  /** Remove adapter-owned gitignored dirs — each adapter must override. */
  clean(_ctx: AdapterPhaseContext = {}): void {
    throw new Error(`adapter ${this.id}: clean not implemented`);
  }

  /** Download raw assets into staging/. */
  stage(_ctx: AdapterPhaseContext = {}): void | Promise<void> {
    const log = stepLog('stage', this.id);
    log.warn(`${this.id} has no stage step`);
  }

  /** Transform staging → data (default: verify or ingest via run). */
  build(ctx: AdapterPhaseContext = {}): void | Promise<void> {
    return this.run({
      fetch: ctx.fetch,
      passthrough: ctx.passthrough,
      phase: 'build',
    });
  }

  /** Publish deliverable artifacts (CDN, etc.). Default no-op. */
  export(_ctx: AdapterPhaseContext = {}): void | Promise<void> {}

  async runPhase(phase: AdapterPhase, ctx: AdapterPhaseContext = {}): Promise<void> {
    switch (phase) {
      case 'clean':
        this.clean(ctx);
        return;
      case 'stage':
        await this.stage(ctx);
        return;
      case 'build':
        await this.build(ctx);
        return;
      case 'export':
        await this.export(ctx);
        return;
      default: {
        const _exhaustive: never = phase;
        throw new Error(`adapter ${this.id}: unknown phase ${_exhaustive}`);
      }
    }
  }
}
