import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import {
  applySchemeBasemap,
  basemapLayerRole,
  schemeBasemapColors,
} from '../../../themes/scheme-basemap'

const uiSrc = join(dirname(fileURLToPath(import.meta.url)), '../../../')
const styleSetup = readFileSync(join(uiSrc, 'components/elements/map/map-style-setup.ts'), 'utf8')
const styleLoad = readFileSync(join(uiSrc, 'components/elements/map/map-public-query.ts'), 'utf8')
const mapInit = readFileSync(join(uiSrc, 'components/elements/map/map-connected-init.ts'), 'utf8')

function contrastRatio(left: string, right: string): number {
  const channel = (value: number) => {
    const scaled = value / 255
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
  }
  const luminance = (hex: string) => {
    const clean = hex.replace('#', '')
    const [r, g, b] = [0, 2, 4].map((offset) => Number.parseInt(clean.slice(offset, offset + 2), 16))
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  }
  const lighter = Math.max(luminance(left), luminance(right))
  const darker = Math.min(luminance(left), luminance(right))
  return (lighter + 0.05) / (darker + 0.05)
}

describe('scheme basemap colors', () => {
  it('gives each named scheme its own land and water colors', () => {
    const solarized = schemeBasemapColors('solarized-dark')
    const gruvbox = schemeBasemapColors('gruvbox-dark')
    expect(solarized?.background).toBe('#002b36')
    expect(solarized?.water).toBe('#268bd2')
    expect(gruvbox?.background).toBe('#282828')
    expect(solarized?.background).not.toBe(gruvbox?.background)
    expect(schemeBasemapColors('light')).toBeNull()
    expect(schemeBasemapColors('dark')).toBeNull()
  })

  it('classifies common basemap layers', () => {
    expect(basemapLayerRole('background', 'background')).toBe('background')
    expect(basemapLayerRole('water', 'fill')).toBe('water')
    expect(basemapLayerRole('highway_major_inner', 'line')).toBe('roadMajor')
    expect(basemapLayerRole('overture-roads-major', 'line')).toBe('roadMajor')
    expect(basemapLayerRole('building', 'fill')).toBe('building')
    expect(basemapLayerRole('place_city', 'symbol')).toBe('label')
    expect(basemapLayerRole('railway_transit', 'line')).toBe('rail')
    expect(basemapLayerRole('h3-cell-1', 'fill')).toBeNull()
  })

  it('reapplies scheme paint after a style reload', () => {
    expect(styleSetup).toMatch(/applySchemeBasemap/)
    expect(styleLoad).toMatch(/resetSchemeBasemapPaint/)
    expect(styleLoad).toMatch(/applySchemeBasemapPaint/)
  })

  it('reapplies scheme paint after map init and provider switches', () => {
    expect(mapInit).toMatch(/_onStyleLoadReaddLayers/)
    expect(mapInit).toMatch(/applySchemeBasemapPaint/)
  })

  it('keeps dark scheme roads, water, and labels distinct from land', () => {
    for (const themeName of [
      'solarized-dark',
      'gruvbox-dark',
      'tokyo-night-dark',
      'dracula-dark',
      'catppuccin-dark',
    ]) {
      const colors = schemeBasemapColors(themeName)
      expect(colors).not.toBeNull()
      expect(contrastRatio(colors!.label, colors!.land)).toBeGreaterThanOrEqual(7)
      expect(contrastRatio(colors!.water, colors!.land)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(colors!.road, colors!.land)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(colors!.roadMajor, colors!.land)).toBeGreaterThanOrEqual(3)
    }
  })

  it('aligns the logger theme with the chosen map theme', () => {
    expect(styleSetup).toMatch(/setWaystoneLogTheme/)
    expect(styleSetup).toMatch(/logThemeForMapTheme/)
  })

  it('recolors basemap paint for a named scheme and restores stock paint for default themes', () => {
    const paint = new Map<string, unknown>([
      ['background:background-color', 'rgb(12,12,12)'],
      ['water:fill-color', 'rgb(27,27,29)'],
    ])
    const map = {
      getStyle: () => ({
        layers: [
          { id: 'background', type: 'background', paint: { 'background-color': 'rgb(12,12,12)' } },
          { id: 'water', type: 'fill', paint: { 'fill-color': 'rgb(27,27,29)' } },
          { id: 'h3-cell-1', type: 'fill', paint: { 'fill-color': '#ff0000' } },
        ],
      }),
      getPaintProperty: (id: string, prop: string) => paint.get(`${id}:${prop}`),
      setPaintProperty: vi.fn((id: string, prop: string, value: unknown) => {
        paint.set(`${id}:${prop}`, value)
      }),
    }

    applySchemeBasemap(map, 'solarized-dark')
    expect(map.setPaintProperty).toHaveBeenCalledWith('background', 'background-color', '#002b36')
    expect(map.setPaintProperty).toHaveBeenCalledWith('water', 'fill-color', '#268bd2')
    expect(map.setPaintProperty).not.toHaveBeenCalledWith('h3-cell-1', 'fill-color', expect.anything())

    applySchemeBasemap(map, 'dark')
    expect(paint.get('background:background-color')).toBe('rgb(12,12,12)')
    expect(paint.get('water:fill-color')).toBe('rgb(27,27,29)')
  })
})
