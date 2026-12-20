/**
 * Built-in map color schemes. Palette ids and role hex values match
 * `@local-hosting/logger` themes so logs and map chrome can share a look.
 * Canvas/surface fills use each palette's canonical background stops.
 */

export type ColorSchemeId =
  | 'solarized-dark'
  | 'solarized-light'
  | 'gruvbox-dark'
  | 'gruvbox-light'
  | 'tokyo-night-dark'
  | 'tokyo-night-light'
  | 'dracula-dark'
  | 'dracula-light'
  | 'catppuccin-dark'
  | 'catppuccin-light';

export type ColorSchemeBackground = 'light' | 'dark';

export type ColorSchemeRoles = {
  module: string;
  message: string;
  meta: string;
  box: string;
  accent: string;
};

export type ColorScheme = {
  id: ColorSchemeId;
  background: ColorSchemeBackground;
  canvas: string;
  surface: string;
  link: string;
  roles: ColorSchemeRoles;
};

export const solarizedDark: ColorScheme = {
  id: 'solarized-dark',
  background: 'dark',
  canvas: '#002b36',
  surface: '#073642',
  link: '#268bd2',
  roles: {
    module: '#93a1a1',
    message: '#eee8d5',
    meta: '#839496',
    box: '#586e75',
    accent: '#2aa198',
  },
};

export const solarizedLight: ColorScheme = {
  id: 'solarized-light',
  background: 'light',
  canvas: '#fdf6e3',
  surface: '#eee8d5',
  link: '#268bd2',
  roles: {
    module: '#586e75',
    message: '#073642',
    meta: '#657b83',
    box: '#93a1a1',
    accent: '#2aa198',
  },
};

export const gruvboxDark: ColorScheme = {
  id: 'gruvbox-dark',
  background: 'dark',
  canvas: '#282828',
  surface: '#3c3836',
  link: '#83a598',
  roles: {
    module: '#a89984',
    message: '#ebdbb2',
    meta: '#928374',
    box: '#3c3836',
    accent: '#8ec07c',
  },
};

export const gruvboxLight: ColorScheme = {
  id: 'gruvbox-light',
  background: 'light',
  canvas: '#fbf1c7',
  surface: '#ebdbb2',
  link: '#458588',
  roles: {
    module: '#7c6f64',
    message: '#3c3836',
    meta: '#928374',
    box: '#bdae93',
    accent: '#689d6a',
  },
};

export const tokyoNightDark: ColorScheme = {
  id: 'tokyo-night-dark',
  background: 'dark',
  canvas: '#1a1b26',
  surface: '#24283b',
  link: '#7aa2f7',
  roles: {
    module: '#7aa2f7',
    message: '#c0caf5',
    meta: '#565f89',
    box: '#24283b',
    accent: '#7dcfff',
  },
};

export const tokyoNightLight: ColorScheme = {
  id: 'tokyo-night-light',
  background: 'light',
  canvas: '#e1e2e7',
  surface: '#d5d6db',
  link: '#2959aa',
  roles: {
    module: '#2959aa',
    message: '#343b58',
    meta: '#6c6e75',
    box: '#d0d2db',
    accent: '#006c86',
  },
};

export const draculaDark: ColorScheme = {
  id: 'dracula-dark',
  background: 'dark',
  canvas: '#282a36',
  surface: '#44475a',
  link: '#8be9fd',
  roles: {
    module: '#6272a4',
    message: '#f8f8f2',
    meta: '#6272a4',
    box: '#44475a',
    accent: '#bd93f9',
  },
};

export const draculaLight: ColorScheme = {
  id: 'dracula-light',
  background: 'light',
  canvas: '#fffbeb',
  surface: '#f1f0ea',
  link: '#036a96',
  roles: {
    module: '#6c664b',
    message: '#1f1f1f',
    meta: '#6c664b',
    box: '#cfcfde',
    accent: '#644ac9',
  },
};

export const catppuccinDark: ColorScheme = {
  id: 'catppuccin-dark',
  background: 'dark',
  canvas: '#1e1e2e',
  surface: '#313244',
  link: '#89b4fa',
  roles: {
    module: '#a6adc8',
    message: '#cdd6f4',
    meta: '#6c7086',
    box: '#313244',
    accent: '#94e2d5',
  },
};

export const catppuccinLight: ColorScheme = {
  id: 'catppuccin-light',
  background: 'light',
  canvas: '#eff1f5',
  surface: '#e6e9ef',
  link: '#1e66f5',
  roles: {
    module: '#6c6f85',
    message: '#4c4f69',
    meta: '#9ca0b0',
    box: '#ccd0da',
    accent: '#179299',
  },
};
