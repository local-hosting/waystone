/**
 * Announce — Vortex pairing broadcast after publish.
 */

import { spawnSync } from 'node:child_process';
import {
  PLATFORM_VORTEX_CODES,
  vortexPlaceFromLatLng,
} from '../lockers/index.js';
import { ensureTrustbaseDataHome, resolveTrustbaseMonorepoRoot } from '../publish/data-home.js';
import type { PublishContext, PublishStepRunner } from '../pipeline/deliver-types.js';
import { printSectionBox } from '../pipeline/section-box.js';
import { c } from '../pipeline/terminal-color.js';

function resolveAnnounceTarget(ctx: PublishContext): { code: string; place?: string } {
  const code = ctx.code ?? PLATFORM_VORTEX_CODES.census;
  if (ctx.place?.trim()) {
    return { code, place: ctx.place.trim() };
  }
  if (ctx.lat !== undefined && ctx.lng !== undefined) {
    return { code, place: vortexPlaceFromLatLng(ctx.lat, ctx.lng) };
  }
  if (code === PLATFORM_VORTEX_CODES.platform) {
    return { code };
  }
  throw new Error(
    'announce requires --place <h3> or --lat/--lng for place-scoped codes (or --code DOPPLER-PLATFORM for bootstrap)'
  );
}

export const runAnnounce: PublishStepRunner = async (ctx) => {
  printSectionBox('Vortex Announce', 'deliver');
  if (ctx.dryRun) {
    const target = resolveAnnounceTarget(ctx);
    console.log(
      `  ${c.dim('code')}  ${target.code}${target.place ? ` — place ${target.place}` : ''} ${c.dim('(dry-run)')}`
    );
    return { ok: true, code: target.code, place: target.place };
  }

  ensureTrustbaseDataHome();
  const target = resolveAnnounceTarget(ctx);
  console.log(
    `  ${c.dim('code')}  ${target.code}${target.place ? ` — place ${target.place}` : ''}`
  );
  const trustbaseRoot = resolveTrustbaseMonorepoRoot();
  const args = [
    'workspace',
    '@trustbase/cli',
    'exec',
    'trustbase',
    'pairing',
    'broadcast',
    target.code,
  ];
  if (target.place) {
    args.push('--place', target.place);
  }

  const result = spawnSync('yarn', args, {
    stdio: 'inherit',
    env: process.env,
    cwd: trustbaseRoot,
  });
  const exitCode = result.status ?? 1;
  if (exitCode !== 0) {
    throw new Error(`announce failed with exit code ${exitCode}`);
  }
  return { ok: true, code: target.code, place: target.place };
};
