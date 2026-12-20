import {
  catppuccinDark,
  catppuccinLight,
  draculaDark,
  draculaLight,
  gruvboxDark,
  gruvboxLight,
  solarizedDark,
  solarizedLight,
  tokyoNightDark,
  tokyoNightLight,
  type ColorScheme,
  type ColorSchemeId,
} from './palettes';

export type { ColorScheme, ColorSchemeBackground, ColorSchemeId, ColorSchemeRoles } from './palettes';

export {
  catppuccinDark,
  catppuccinLight,
  draculaDark,
  draculaLight,
  gruvboxDark,
  gruvboxLight,
  solarizedDark,
  solarizedLight,
  tokyoNightDark,
  tokyoNightLight,
};

/** Canonical dark/light pairs, matching `@local-hosting/logger`. */
export const BUILT_IN_THEME_PAIRS = [
  ['solarized-dark', 'solarized-light'],
  ['gruvbox-dark', 'gruvbox-light'],
  ['tokyo-night-dark', 'tokyo-night-light'],
  ['dracula-dark', 'dracula-light'],
  ['catppuccin-dark', 'catppuccin-light'],
] as const;

export const BUILT_IN_THEMES: Record<ColorSchemeId, ColorScheme> = {
  'solarized-dark': solarizedDark,
  'solarized-light': solarizedLight,
  'gruvbox-dark': gruvboxDark,
  'gruvbox-light': gruvboxLight,
  'tokyo-night-dark': tokyoNightDark,
  'tokyo-night-light': tokyoNightLight,
  'dracula-dark': draculaDark,
  'dracula-light': draculaLight,
  'catppuccin-dark': catppuccinDark,
  'catppuccin-light': catppuccinLight,
};

export function builtInThemeIds(): ColorSchemeId[] {
  return BUILT_IN_THEME_PAIRS.flatMap(([dark, light]) => [dark, light]);
}

export function isColorSchemeId(name: string): name is ColorSchemeId {
  return name in BUILT_IN_THEMES;
}

export function getColorScheme(name: string): ColorScheme | undefined {
  return isColorSchemeId(name) ? BUILT_IN_THEMES[name] : undefined;
}

export function pairedColorSchemeId(name: ColorSchemeId): ColorSchemeId {
  for (const [dark, light] of BUILT_IN_THEME_PAIRS) {
    if (name === dark) return light;
    if (name === light) return dark;
  }
  return name;
}
