import { describe, expect, it } from 'vitest';
import {
  formatHighlightedJson,
  formatJsonPanelDisplay,
  highlightJson,
  jsonPanelsLayoutState,
  rawJsonHref,
  summarizeGeoJsonPayload,
} from '../../../core/view/shape-json-panel.js';

describe('shape json panel', () => {
  it('builds raw json href with .json suffix', () => {
    expect(rawJsonHref('/us/zip/01585')).toBe('/country/us/zip/01585.json');
    expect(rawJsonHref('/us/state/al/01007')).toBe('/country/us/state/al/01007.json');
    expect(rawJsonHref('/us/zip/01585.json')).toBe('/country/us/zip/01585.json');
  });

  it('color-codes json tokens', () => {
    const html = highlightJson('{\n  "zip": "01585"\n}');
    expect(html).toContain('<span class="json-key">"zip":</span>');
    expect(html).toContain('<span class="json-string">"01585"</span>');
  });

  it('formats feature payloads', () => {
    const html = formatHighlightedJson({
      type: 'Feature',
      properties: { zip: '01585', fips: '01007' },
    });
    expect(html).toContain('class="json-key"');
    expect(html).toContain('class="json-string"');
    expect(html).toContain('01585');
  });

  it('keeps catalog-only and geojson-only layouts mutually exclusive', () => {
    expect(jsonPanelsLayoutState('catalog')).toEqual({
      split: false,
      catalogHidden: false,
      geojsonHidden: true,
    });
    expect(jsonPanelsLayoutState('geojson')).toEqual({
      split: false,
      catalogHidden: true,
      geojsonHidden: false,
    });
    expect(jsonPanelsLayoutState('split')).toEqual({
      split: true,
      catalogHidden: false,
      geojsonHidden: false,
    });
  });

  it('summarizes large feature collections without highlighting', () => {
    const summary = summarizeGeoJsonPayload(
      {
        type: 'FeatureCollection',
        features: Array.from({ length: 20 }, (_, index) => ({
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
          properties: { id: index },
        })),
      },
      500_000
    );
    expect(summary).toContain('FeatureCollection');
    expect(summary).toContain('20');
    expect(summary).toContain('Open raw link');
  });

  it('falls back to summary when serialized JSON exceeds highlight budget', () => {
    const display = formatJsonPanelDisplay({
      type: 'FeatureCollection',
      features: Array.from({ length: 3000 }, () => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [0, 0] },
        properties: { label: 'x'.repeat(200) },
      })),
    });
    expect('text' in display).toBe(true);
    if ('text' in display) {
      expect(display.text).toContain('FeatureCollection');
    }
  });
});
