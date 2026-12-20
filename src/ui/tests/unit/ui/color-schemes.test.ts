import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import {
  BUILT_IN_THEME_PAIRS,
  builtInThemeIds,
  getColorScheme,
} from '../../../themes/index'
import {
  getTheme,
  isValidTheme,
  themeBackground,
  themeClassNames,
  toggleThemeName,
} from '../../../utils/map-surface/theme'
import { renderSchemeCss } from '../../../themes/scheme-css'

const uiSrc = join(dirname(fileURLToPath(import.meta.url)), '../../../')
const themeCss = readFileSync(join(uiSrc, 'theme.css'), 'utf8')
const schemeCss = readFileSync(join(uiSrc, 'themes/schemes.css'), 'utf8')

describe('built-in color schemes', () => {
  it('ships the same dark/light palette pairs as @local-hosting/logger', () => {
    expect(BUILT_IN_THEME_PAIRS).toEqual([
      ['solarized-dark', 'solarized-light'],
      ['gruvbox-dark', 'gruvbox-light'],
      ['tokyo-night-dark', 'tokyo-night-light'],
      ['dracula-dark', 'dracula-light'],
      ['catppuccin-dark', 'catppuccin-light'],
    ])
    expect(builtInThemeIds()).toEqual(BUILT_IN_THEME_PAIRS.flatMap(([dark, light]) => [dark, light]))
  })

  it('accepts logger scheme ids as map themes and keeps light/dark aliases', () => {
    expect(isValidTheme('light')).toBe(true)
    expect(isValidTheme('dark')).toBe(true)
    expect(isValidTheme('solarized-dark')).toBe(true)
    expect(isValidTheme('catppuccin-light')).toBe(true)
    expect(isValidTheme('unknown-scheme')).toBe(false)
  })

  it('maps named schemes onto dark or light basemap styles', () => {
    expect(getTheme('solarized-dark')).toMatchObject({
      name: 'solarized-dark',
      mapStyle: 'dataviz-dark',
    })
    expect(getTheme('gruvbox-light')).toMatchObject({
      name: 'gruvbox-light',
      mapStyle: 'dataviz',
    })
    expect(themeBackground('tokyo-night-dark')).toBe('dark')
    expect(themeBackground('tokyo-night-light')).toBe('light')
    expect(themeBackground('dracula-light')).toBe('light')
    expect(themeBackground('dark')).toBe('dark')
    expect(themeBackground('light')).toBe('light')
  })

  it('toggles a named scheme to its pair', () => {
    expect(toggleThemeName('solarized-dark')).toBe('solarized-light')
    expect(toggleThemeName('catppuccin-light')).toBe('catppuccin-dark')
    expect(toggleThemeName('dark')).toBe('light')
    expect(toggleThemeName('light')).toBe('dark')
  })

  it('uses logger accent and message colors on map chrome tokens', () => {
    const solarizedDark = getColorScheme('solarized-dark')
    expect(solarizedDark?.roles.accent).toBe('#2aa198')
    expect(solarizedDark?.roles.message).toBe('#eee8d5')

    const css = renderSchemeCss()
    expect(css).toContain('ws-map.ws-theme-solarized-dark')
    expect(css).toContain('--ws-key-color: #2aa198')
    expect(css).toContain('--ws-popup-text: #eee8d5')
    expect(schemeCss).toBe(css)
    expect(themeCss).toContain("@import './themes/schemes.css'")
  })

  it('lists a theme class for every built-in scheme', () => {
    expect(themeClassNames()).toEqual([
      'ws-theme-light',
      'ws-theme-dark',
      ...builtInThemeIds().map((id) => `ws-theme-${id}`),
    ])
  })
})
