import { getColorScheme } from './index';

export type WorkspaceSchemeTokens = {
  canvas: string;
  paper: string;
  ink: string;
  muted: string;
  line: string;
};

/** Demo/host chrome colors for a named scheme. Default light/dark stay on stock tokens. */
export function workspaceSchemeTokens(themeName: string): WorkspaceSchemeTokens | null {
  const scheme = getColorScheme(themeName);
  if (!scheme) return null;
  return {
    canvas: scheme.canvas,
    paper: scheme.surface,
    ink: scheme.roles.message,
    muted: scheme.roles.meta,
    line: scheme.roles.box,
  };
}
