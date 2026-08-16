/**
 * Build `build/pack/manifest.json` from compile stack outputs.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  BUILD_DIR,
  DEMOGRAPHICS_BUILD,
  GEOREF_BUILD,
  MIGRATION_BUILD,
  WEATHER_BUILD,
  PACK_BUILD,
} from '../repo-paths.js';
import { ensureDir, writeJson } from '../fs/io.js';
import type {
  PackArtifactEntry,
  PackManifestV1,
  PackProfile,
  PackStackSummary,
} from './pack-manifest.js';

/** Locker-oriented stacks only — shapes live on Globe CDN, not in pack by default. */
const STACK_BUILD_DIRS: Record<string, string> = {
  'georef-conus': GEOREF_BUILD,
  'demographics-conus': DEMOGRAPHICS_BUILD,
  'migration-conus': MIGRATION_BUILD,
  'weather-conus': WEATHER_BUILD,
};

function walkArtifacts(root: string, dir: string, out: PackArtifactEntry[]): void {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      walkArtifacts(root, full, out);
      continue;
    }
    out.push({
      relativePath: path.relative(root, full),
      bytes: stat.size,
    });
  }
}

function shouldIncludeArtifact(
  profile: PackProfile,
  stackId: string,
  relativePath: string
): boolean {
  if (profile !== 'edge-local') return true;

  if (stackId === 'georef-conus') {
    if (relativePath.startsWith('shapes/')) return false;
    return relativePath.startsWith('crosswalks/') || relativePath === 'catalog.json';
  }

  if (stackId === 'demographics-conus') {
    return relativePath.startsWith('cells/') || relativePath === 'catalog.json';
  }

  return true;
}

function summarizeStack(
  stackId: string,
  buildDir: string,
  profile: PackProfile
): PackStackSummary | null {
  if (!fs.existsSync(buildDir)) return null;

  const allArtifacts: PackArtifactEntry[] = [];
  walkArtifacts(buildDir, buildDir, allArtifacts);

  const artifacts = allArtifacts.filter((a) =>
    shouldIncludeArtifact(profile, stackId, a.relativePath)
  );

  if (artifacts.length === 0) return null;

  const catalogPath = path.join(buildDir, 'catalog.json');
  const manifestPath = path.join(buildDir, 'manifest.json');
  const catalogRel =
    (fs.existsSync(catalogPath) && 'catalog.json') ||
    (fs.existsSync(manifestPath) && 'manifest.json') ||
    undefined;

  return {
    stackId,
    buildDir,
    catalogPath: catalogRel,
    artifactCount: artifacts.length,
    totalBytes: artifacts.reduce((sum, a) => sum + a.bytes, 0),
    artifacts,
  };
}

export type BuildPackManifestOptions = {
  profile?: PackProfile;
  stackIds?: string[];
  dryRun?: boolean;
};

export function buildPackManifest(options: BuildPackManifestOptions = {}): PackManifestV1 {
  const profile = options.profile ?? 'platform';
  const requested = options.stackIds ?? Object.keys(STACK_BUILD_DIRS);

  const stacks: PackStackSummary[] = [];
  for (const stackId of requested) {
    const buildDir = STACK_BUILD_DIRS[stackId];
    if (!buildDir) {
      throw new Error(`pack: unknown stack "${stackId}"`);
    }
    const summary = summarizeStack(stackId, buildDir, profile);
    if (summary) stacks.push(summary);
  }

  if (stacks.length === 0) {
    throw new Error(
      `pack: no built stacks found under ${BUILD_DIR} — run compile first (requested: ${requested.join(', ')})`
    );
  }

  const manifest: PackManifestV1 = {
    version: 1,
    profile,
    builtAt: new Date().toISOString(),
    stacks,
  };

  if (!options.dryRun) {
    ensureDir(PACK_BUILD);
    writeJson(path.join(PACK_BUILD, 'manifest.json'), manifest);
  }

  return manifest;
}
