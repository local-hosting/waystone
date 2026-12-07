/**
 * Theme system – style values live in CSS (theme.css).
 * Import theme.css in your app: import 'waystone/ui/theme.css'
 * Theme logic here: name + mapStyle only; CSS provides --ws-* variables via :root and ws-map.ws-theme-*.
 */

// ============================================================================
// Types
// ============================================================================

export type ThemeName = 'light' | 'dark';

export interface Theme {
  name: ThemeName;
  /** MapTiler style name (e.g., 'dataviz', 'dataviz-dark') */
  mapStyle: string;
}

// ============================================================================
// Theme definitions (logic only; styles in theme.css)
// ============================================================================

export const darkTheme: Theme = {
  name: 'dark',
  mapStyle: 'dataviz-dark',
};

export const lightTheme: Theme = {
  name: 'light',
  mapStyle: 'dataviz',
};

const themes: Map<ThemeName, Theme> = new Map([
  ['dark', darkTheme],
  ['light', lightTheme],
]);

let currentTheme: Theme = darkTheme;

// ============================================================================
// Theme API
// ============================================================================

export function getTheme(name: ThemeName): Theme {
  if (name === 'dark') {
    return darkTheme ?? { name: 'dark', mapStyle: 'dataviz-dark' };
  }
  return lightTheme ?? { name: 'light', mapStyle: 'dataviz' };
}

export function getCurrentTheme(): Theme {
  return currentTheme;
}

export function setCurrentTheme(name: ThemeName): Theme {
  currentTheme = getTheme(name);
  return currentTheme;
}

export function getThemeNames(): ThemeName[] {
  return Array.from(themes.keys());
}

export function isValidTheme(name: string): name is ThemeName {
  return themes.has(name as ThemeName);
}

/**
 * Detect system color scheme preference.
 * Returns 'dark' if prefers-color-scheme: dark, otherwise 'light'.
 */
export function getSystemTheme(): ThemeName {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Get the MediaQueryList for system color scheme.
 * Useful for listening to system theme changes.
 */
export function getSystemThemeMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || !window.matchMedia) return null;
  return window.matchMedia('(prefers-color-scheme: dark)');
}

export type MapThemeController = {
  getThemeName: () => ThemeName;
  setThemeName: (name: ThemeName) => void;
  toggleThemeName: () => ThemeName;
  destroy: () => void;
};

export type MapThemeControllerOptions = {
  initialThemeName?: ThemeName;
  followSystem?: boolean;
  onChange: (name: ThemeName, source: 'initial' | 'system' | 'user') => void;
};

/** Reusable light/dark state with system preference and explicit user override. */
export function createMapThemeController(
  options: MapThemeControllerOptions
): MapThemeController {
  let themeName = options.initialThemeName ?? getSystemTheme();
  let followingSystem =
    options.followSystem !== false && options.initialThemeName === undefined;
  const mediaQuery = followingSystem ? getSystemThemeMediaQuery() : null;

  const onSystemChange = (event: MediaQueryListEvent) => {
    if (!followingSystem) return;
    themeName = event.matches ? 'dark' : 'light';
    setCurrentTheme(themeName);
    options.onChange(themeName, 'system');
  };

  mediaQuery?.addEventListener?.('change', onSystemChange);
  setCurrentTheme(themeName);
  options.onChange(themeName, 'initial');

  return {
    getThemeName: () => themeName,
    setThemeName: (name: ThemeName) => {
      if (!isValidTheme(name)) return;
      followingSystem = false;
      themeName = name;
      setCurrentTheme(name);
      options.onChange(name, 'user');
    },
    toggleThemeName: () => {
      const next: ThemeName = themeName === 'dark' ? 'light' : 'dark';
      followingSystem = false;
      themeName = next;
      setCurrentTheme(next);
      options.onChange(next, 'user');
      return next;
    },
    destroy: () => {
      mediaQuery?.removeEventListener?.('change', onSystemChange);
    },
  };
}

// ============================================================================
// Class-based theming (styles from theme.css)
// ============================================================================

const THEME_CLASS_LIGHT = 'ws-theme-light';
const THEME_CLASS_DARK = 'ws-theme-dark';

/**
 * No-op. Styles are in theme.css – ensure your app imports it:
 * import 'waystone/ui/theme.css'
 */
export function injectThemeStyles(): void {
  /* Styles live in theme.css; app must import it. */
}

/**
 * Apply theme by class so CSS (theme.css) supplies --ws-* variables.
 */
export function applyThemeToElement(element: HTMLElement, theme: Theme): void {
  element.classList.remove(THEME_CLASS_LIGHT, THEME_CLASS_DARK);
  element.classList.add(theme.name === 'dark' ? THEME_CLASS_DARK : THEME_CLASS_LIGHT);
}

/**
 * Remove theme class from element (reverts to :root / media defaults).
 */
export function removeThemeFromElement(element: HTMLElement): void {
  element.classList.remove(THEME_CLASS_LIGHT, THEME_CLASS_DARK);
}

// ============================================================================
// CSS variable helpers (read from CSS; no style values in TS)
// ============================================================================

export function getCSSVariable(
  element: Element | null,
  property: string,
  defaultValue: string
): string {
  if (!element || typeof getComputedStyle === 'undefined') return defaultValue;
  const value = getComputedStyle(element).getPropertyValue(property).trim();
  return value || defaultValue;
}

export function getCSSVariableNumber(
  element: Element | null,
  property: string,
  defaultValue: number
): number {
  const value = getCSSVariable(element, property, String(defaultValue));
  const parsed = parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
}
