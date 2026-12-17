import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const themeCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../theme.css'),
  'utf8'
);

const mapBase = readFileSync(
  join(
    dirname(fileURLToPath(import.meta.url)),
    '../../../components/elements/map/map-base.ts'
  ),
  'utf8'
);

describe('ws-map controls-always', () => {
  it('observes controls-always so hosts can keep chrome visible without selection', () => {
    expect(mapBase).toMatch(/observedAttributes[\s\S]*'controls-always'/);
  });

  it('shows ctrl-groups even when the map is not ws-selected', () => {
    expect(themeCss).toMatch(
      /ws-map\.ws-controls-always[\s\S]*\.maplibregl-ctrl-group[\s\S]*display:\s*block\s*!important/
    );
    expect(themeCss).toMatch(
      /ws-map\.ws-controls-always[\s\S]*\.mapboxgl-ctrl-group[\s\S]*display:\s*block\s*!important/
    );
  });
});
