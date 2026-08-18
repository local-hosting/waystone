import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { GEOREF_BUILD, PACK_BUILD } from '@doppler-group/fieldwise-shapes-build/paths';
import { buildPackManifest } from '../../../src/pack/build-manifest.js';

const hasGeorefBuild = fs.existsSync(path.join(GEOREF_BUILD, 'catalog.json'));

describe('10-pack manifest', () => {
  it('rejects unknown stack ids', () => {
    expect(() =>
      buildPackManifest({ stackIds: ['not-a-stack'], dryRun: true })
    ).toThrow(/unknown stack/);
  });

  it('edge-local profile excludes georef shapes when build exists', () => {
    if (!hasGeorefBuild) return;

    const manifest = buildPackManifest({
      profile: 'edge-local',
      stackIds: ['us-geo-index'],
      dryRun: true,
    });

    const georef = manifest.stacks.find((s) => s.stackId === 'us-geo-index');
    expect(georef).toBeDefined();
    expect(georef!.artifacts.every((a) => !a.relativePath.startsWith('shapes/'))).toBe(true);
    expect(georef!.artifacts.some((a) => a.relativePath.startsWith('crosswalks/'))).toBe(true);
  });

  it('defaults to locker compile stacks only', () => {
    if (!hasGeorefBuild) return;

    const manifest = buildPackManifest({ dryRun: true });
    const ids = manifest.stacks.map((s) => s.stackId);
    expect(ids).not.toContain('platform-geo');
  });

  it('georef catalog v2 points shapes at CDN when build is current', () => {
    if (!hasGeorefBuild) return;

    const catalog = JSON.parse(
      fs.readFileSync(path.join(GEOREF_BUILD, 'catalog.json'), 'utf8')
    ) as { version?: number; cdn?: { countiesAll?: string }; lockerKeys?: { shapes?: string } };

    if (catalog.version !== 2) return;

    expect(catalog.cdn?.countiesAll).toBe('/us/indexes/counties.json');
    expect(catalog.lockerKeys?.shapes).toBeUndefined();
  });

  it('writes manifest.json when not dry-run and build exists', () => {
    if (!hasGeorefBuild) return;

    buildPackManifest({ stackIds: ['us-geo-index'], dryRun: false });
    expect(fs.existsSync(path.join(PACK_BUILD, 'manifest.json'))).toBe(true);
  });
});
