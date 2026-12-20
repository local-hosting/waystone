import { describe, expect, it } from 'vitest'
import { workspaceSchemeTokens } from '../../../themes/workspace-scheme'

describe('workspaceSchemeTokens', () => {
  it('returns unique canvas colors for named schemes', () => {
    expect(workspaceSchemeTokens('solarized-dark')).toEqual({
      canvas: '#002b36',
      paper: '#073642',
      ink: '#eee8d5',
      muted: '#839496',
      line: '#586e75',
    })
    expect(workspaceSchemeTokens('gruvbox-dark')?.canvas).toBe('#282828')
    expect(workspaceSchemeTokens('catppuccin-light')?.paper).toBe('#e6e9ef')
    expect(workspaceSchemeTokens('solarized-light')?.canvas).not.toBe(
      workspaceSchemeTokens('gruvbox-light')?.canvas,
    )
  })

  it('leaves default light and dark on the stock workspace chrome', () => {
    expect(workspaceSchemeTokens('light')).toBeNull()
    expect(workspaceSchemeTokens('dark')).toBeNull()
  })
})
