import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { buildGlobeRootManifest } from '../../../core/publish/globe-namespace.js';
import { writeShapesCdnViewAssets } from '../../../core/view/write-view-assets.js';

describe('writeShapesCdnViewAssets', () => {
  it('writes Shapes as the html document title', async () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-view-'));
    await writeShapesCdnViewAssets(destRoot);

    const shapeHtml = fs.readFileSync(path.join(destRoot, '_view/shape.html'), 'utf8');
    const browseHtml = fs.readFileSync(path.join(destRoot, '_view/browse.html'), 'utf8');
    const indexHtml = fs.readFileSync(path.join(destRoot, 'index.html'), 'utf8');

    expect(shapeHtml).toContain('<title>Shapes</title>');
    expect(shapeHtml).not.toContain('<title>Globe CDN</title>');
    expect(browseHtml).toContain('<title>Shapes</title>');
    expect(indexHtml).toContain('<title>Shapes</title>');
  });

  it('styles active browse rows with an accent bar', async () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-view-'));
    await writeShapesCdnViewAssets(destRoot);

    const shellCss = fs.readFileSync(path.join(destRoot, '_view/shape-shell.css'), 'utf8');
    expect(shellCss).toContain('.browse-row.is-active');
    expect(shellCss).toMatch(/box-shadow:\s*inset 3px 0 0/);
  });

  it('embeds globe-boot on index.html when root manifest is provided', async () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-view-'));
    const manifest = buildGlobeRootManifest([], new Date().toISOString(), [], {
      includeUs: true,
      includeH3: true,
    });

    await writeShapesCdnViewAssets(destRoot, { rootManifest: manifest });

    const indexHtml = fs.readFileSync(path.join(destRoot, 'index.html'), 'utf8');
    expect(indexHtml).toContain('id="globe-boot"');
    expect(indexHtml).toContain('"id":"h3"');
    expect(fs.existsSync(path.join(destRoot, '_view/shape.js'))).toBe(true);
  });

  it('splits MapTiler/MapLibre into a vendor chunk', async () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-view-bundle-'));
    await writeShapesCdnViewAssets(destRoot);

    const shapeBytes = fs.statSync(path.join(destRoot, '_view/shape.js')).size;
    const vendorPath = path.join(destRoot, '_view/vendor/maptiler-sdk.mjs');
    const vendorBytes = fs.statSync(vendorPath).size;

    expect(shapeBytes).toBeLessThan(2 * 1024 * 1024);
    expect(vendorBytes).toBeGreaterThan(1 * 1024 * 1024);
    expect(vendorBytes).toBeLessThan(3 * 1024 * 1024);

    const shapeHtml = fs.readFileSync(path.join(destRoot, '_view/shape.html'), 'utf8');
    expect(shapeHtml).toContain('type="importmap"');
    expect(shapeHtml).toContain('/_view/vendor/maptiler-sdk.css');
  });
});