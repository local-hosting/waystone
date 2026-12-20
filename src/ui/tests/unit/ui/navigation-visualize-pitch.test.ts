import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const uiRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');

describe('navigation visualizePitch', () => {
  it('enables pitch visualization on the compass for Mapbox and MapLibre hosts', () => {
    const mapbox = readFileSync(join(uiRoot, 'providers/mapbox-provider.ts'), 'utf8');
    const maplibre = readFileSync(
      join(uiRoot, 'providers/maplibre-style-provider.ts'),
      'utf8'
    );
    const protomaps = readFileSync(join(uiRoot, 'providers/protomaps-provider.ts'), 'utf8');

    expect(mapbox).toMatch(
      /case 'navigation':[\s\S]*?visualizePitch:\s*options\.visualizePitch !== false/,
    );
    expect(maplibre).toMatch(
      /case 'navigation':[\s\S]*?visualizePitch:\s*options\.visualizePitch !== false/,
    );
    expect(protomaps).toMatch(
      /case 'navigation':[\s\S]*?visualizePitch:\s*options\.visualizePitch !== false/,
    );
    expect(mapbox).not.toMatch(/case 'navigation':[\s\S]*?visualizePitch:\s*false/);
    expect(maplibre).not.toMatch(/case 'navigation':[\s\S]*?visualizePitch:\s*false/);
    expect(protomaps).not.toMatch(/case 'navigation':[\s\S]*?visualizePitch:\s*false/);
  });
});
