/**
 * Theme system – style values live in CSS (theme.css).
 * Import theme.css in your app: import 'waystone/ui/theme.css'
 * Theme logic here: name + mapStyle only; CSS provides --ws-* variables via :root and ws-map.ws-theme-*.
 */
import type { ColorSchemeId } from '../../themes/palettes';
export type ThemeMode = 'light' | 'dark';
export type ThemeName = ThemeMode | ColorSchemeId;
export interface Theme {
    name: ThemeName;
    /** MapTiler style name (e.g., 'dataviz', 'dataviz-dark') */
    mapStyle: string;
}
export declare const darkTheme: Theme;
export declare const lightTheme: Theme;
export declare function themeBackground(name: string): ThemeMode;
export declare function toggleThemeName(name: ThemeName): ThemeName;
export declare function themeClassNames(): string[];
export declare function getTheme(name: ThemeName): Theme;
export declare function getCurrentTheme(): Theme;
export declare function setCurrentTheme(name: ThemeName): Theme;
export declare function getThemeNames(): ThemeName[];
export declare function isValidTheme(name: string): name is ThemeName;
/**
 * Detect system color scheme preference.
 * Returns 'dark' if prefers-color-scheme: dark, otherwise 'light'.
 */
export declare function getSystemTheme(): ThemeMode;
/**
 * Get the MediaQueryList for system color scheme.
 * Useful for listening to system theme changes.
 */
export declare function getSystemThemeMediaQuery(): MediaQueryList | null;
export declare type MapThemeController = {
    getThemeName: () => ThemeName;
    setThemeName: (name: ThemeName) => void;
    toggleThemeName: () => ThemeName;
    destroy: () => void;
};
export declare type MapThemeControllerOptions = {
    initialThemeName?: ThemeName;
    followSystem?: boolean;
    onChange: (name: ThemeName, source: "initial" | "system" | "user") => void;
};
export declare function createMapThemeController(options: MapThemeControllerOptions): MapThemeController;
/**
 * No-op. Styles are in theme.css – ensure your app imports it:
 * import 'waystone/ui/theme.css'
 */
export declare function injectThemeStyles(): void;
/**
 * Apply theme by class so CSS (theme.css) supplies --ws-* variables.
 */
export declare function applyThemeToElement(element: HTMLElement, theme: Theme): void;
/**
 * Remove theme class from element (reverts to :root / media defaults).
 */
export declare function removeThemeFromElement(element: HTMLElement): void;
export declare function getCSSVariable(element: Element | null, property: string, defaultValue: string): string;
export declare function getCSSVariableNumber(element: Element | null, property: string, defaultValue: number): number;
