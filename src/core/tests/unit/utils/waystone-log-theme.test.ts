/**
 * Map theme → @local-hosting/logger theme.
 * Named schemes keep their logger ids. Default dark stays dark; Tokyo Night stays night.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const createBrowserLogger = vi.hoisted(() => vi.fn(() => ({
  child: vi.fn(() => ({
    debug: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    event: vi.fn(),
    child: vi.fn(),
  })),
  debug: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  event: vi.fn(),
})));

vi.mock('@local-hosting/logger/browser', () => ({
  createBrowserLogger,
}));

import {
  WAYSTONE_LOG_THEME,
  logThemeForMapTheme,
} from '../../../utils/waystone-log-theme';
import {
  createWaystoneLogger,
  getWaystoneLogTheme,
  setWaystoneLogTheme,
} from '../../../utils/logger';

describe('waystone log theme', () => {
  beforeEach(() => {
    createBrowserLogger.mockClear();
  });

  it('keeps Tokyo Night distinct from default dark and light', () => {
    expect(logThemeForMapTheme('tokyo-night-dark')).toBe('tokyo-night-dark');
    expect(logThemeForMapTheme('tokyo-night-light')).toBe('tokyo-night-light');
    expect(logThemeForMapTheme('dark')).toBe('solarized-dark');
    expect(logThemeForMapTheme('light')).toBe('solarized-light');
    expect(logThemeForMapTheme('dark')).not.toBe('tokyo-night-dark');
    expect(logThemeForMapTheme('solarized-dark')).toBe('solarized-dark');
    expect(logThemeForMapTheme('gruvbox-light')).toBe('gruvbox-light');
  });

  it('defaults runtime logs to logger dark, not Tokyo Night', () => {
    expect(WAYSTONE_LOG_THEME).toBe('solarized-dark');
  });

  it('rebuilds the logger on the chosen map theme', () => {
    const logger = createWaystoneLogger('map', { windowFlag: '__TEST_LOG_THEME__' });
    logger.setDebugEnabled(true);
    setWaystoneLogTheme(logThemeForMapTheme('tokyo-night-dark'));
    expect(createBrowserLogger).toHaveBeenCalledWith(
      'waystone',
      expect.objectContaining({ theme: 'tokyo-night-dark' }),
    );
    logger.debug.log('night');
    setWaystoneLogTheme(logThemeForMapTheme('dark'));
    expect(createBrowserLogger).toHaveBeenCalledWith(
      'waystone',
      expect.objectContaining({ theme: 'solarized-dark' }),
    );
    setWaystoneLogTheme(WAYSTONE_LOG_THEME);
  });

  it('keeps the chosen map theme when a second logger copy loads', async () => {
    setWaystoneLogTheme(logThemeForMapTheme('tokyo-night-dark'));
    vi.resetModules();
    const secondCopy = await import('../../../utils/logger');
    expect(secondCopy.getWaystoneLogTheme()).toBe('tokyo-night-dark');
    secondCopy.setWaystoneLogTheme(WAYSTONE_LOG_THEME);
    expect(getWaystoneLogTheme()).toBe('solarized-dark');
  });
});
