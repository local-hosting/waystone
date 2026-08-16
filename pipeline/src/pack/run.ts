/**
 * Pack — offline / edge bundle manifest over compile `build/` artifacts.
 */

import { formatBytes } from '../pipeline/log.js';
import { isPackProfile } from './pack-manifest.js';
import type { PublishContext } from '../pipeline/deliver-types.js';
import { buildPackManifest } from './build-manifest.js';
import { printSectionBox, printSuccess } from '../pipeline/section-box.js';
import { c } from '../pipeline/terminal-color.js';

export const runPack = async (ctx: PublishContext) => {
  const profileArg = ctx.profile ?? 'platform';
  if (!isPackProfile(profileArg)) {
    throw new Error(
      `pack: unknown profile "${profileArg}" — use platform | edge-local`
    );
  }

  printSectionBox('Pack Deliver', profileArg);
  if (ctx.dryRun) console.log(`  ${c.dim('dry-run')}  yes`);
  if (ctx.stacks?.length) {
    console.log(`  ${c.dim('stacks')}   ${ctx.stacks.join(', ')}`);
  }

  const manifest = buildPackManifest({
    profile: profileArg,
    stackIds: ctx.stacks,
    dryRun: ctx.dryRun,
  });

  for (const stack of manifest.stacks) {
    console.log(
      `  ${stack.stackId}: ${stack.artifactCount} artifacts, ${formatBytes(stack.totalBytes)}`
    );
  }

  const totalBytes = manifest.stacks.reduce((sum, s) => sum + s.totalBytes, 0);
  if (!ctx.dryRun) {
    console.log(`  ${c.dim('wrote')}   build/pack/manifest.json`);
  }
  printSuccess(
    `pack deliver: ${manifest.stacks.length} stacks, ${formatBytes(totalBytes)}` +
      (ctx.dryRun ? ' [dry-run]' : '')
  );

  return manifest;
};
