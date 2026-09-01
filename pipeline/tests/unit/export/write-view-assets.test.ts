import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { buildGlobeRootManifest } from '../../../src/export/globe-namespace.js';
import { writeShapesCdnViewAssets } from '../../../src/export/write-view-assets.js';

describe('writeShapesCdnViewAssets', () => {
  it('writes Shapes as the html document title', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-view-'));
    writeShapesCdnViewAssets(destRoot);

    const shapeHtml = fs.readFileSync(path.join(destRoot, '_view/shape.html'), 'utf8');
    const browseHtml = fs.readFileSync(path.join(destRoot, '_view/browse.html'), 'utf8');
    const indexHtml = fs.readFileSync(path.join(destRoot, 'index.html'), 'utf8');

    expect(shapeHtml).toContain('<title>Shapes</title>');
    expect(shapeHtml).not.toContain('<title>Globe CDN</title>');
    expect(browseHtml).toContain('<title>Shapes</title>');
    expect(indexHtml).toContain('<title>Shapes</title>');
  });

  it('styles active browse rows with an accent bar', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-view-'));
    writeShapesCdnViewAssets(destRoot);

    const shellCss = fs.readFileSync(path.join(destRoot, '_view/shape-shell.css'), 'utf8');
    expect(shellCss).toContain('.browse-row.is-active');
    expect(shellCss).toMatch(/box-shadow:\s*inset 3px 0 0/);
  });

  it('embeds globe-boot on index.html when root manifest is provided', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-view-'));
    const manifest = buildGlobeRootManifest([], new Date().toISOString(), [], {
      includeUs: true,
      includeH3: true,
    });

    writeShapesCdnViewAssets(destRoot, { rootManifest: manifest });

    const indexHtml = fs.readFileSync(path.join(destRoot, 'index.html'), 'utf8');
    expect(indexHtml).toContain('id="globe-boot"');
    expect(indexHtml).toContain('"id":"h3"');
    expect(fs.existsSync(path.join(destRoot, '_view/shape.js'))).toBe(true);
  });

  it('keeps shape.js under 6 MB with tree shaking', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-view-bundle-'));
    writeShapesCdnViewAssets(destRoot);
    const bytes = fs.statSync(path.join(destRoot, '_view/shape.js')).size;
    expect(bytes).toBeLessThan(6 * 1024 * 1024);
  });
});
