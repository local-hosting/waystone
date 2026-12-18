/**
 * Debug logger — createLogger, setDebugEnabled, isDebugEnabled, @local-hosting/logger routing
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const pbSpy = vi.hoisted(() => ({
  debug: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  event: vi.fn(),
  child: vi.fn(),
}));

vi.mock('@local-hosting/logger/browser', () => ({
  createBrowserLogger: vi.fn(() => ({
    child: pbSpy.child.mockImplementation(() => ({
      debug: pbSpy.debug,
      warn: pbSpy.warn,
      error: pbSpy.error,
      event: pbSpy.event,
      child: pbSpy.child,
    })),
    debug: pbSpy.debug,
    warn: pbSpy.warn,
    error: pbSpy.error,
    event: pbSpy.event,
  })),
}));

import { createLogger, createWaystoneLogger, waystoneNotify, waystoneTag } from '../../../utils/logger';

const FLAG = '__TEST_LOGGER_DEBUG__';

function getWindow(): Record<string, boolean | undefined> {
  return typeof window !== 'undefined'
    ? (window as unknown as Record<string, boolean | undefined>)
    : (globalThis as unknown as Record<string, boolean | undefined>);
}

describe('logger', () => {
  beforeEach(() => {
    pbSpy.debug.mockClear();
    pbSpy.warn.mockClear();
    pbSpy.error.mockClear();
    pbSpy.event.mockClear();
    pbSpy.child.mockClear();
    const win = getWindow();
    delete win[FLAG];
  });

  afterEach(() => {
    const win = getWindow();
    delete win[FLAG];
  });

  describe('createLogger', () => {
    it('should return debug, setDebugEnabled, and isDebugEnabled', () => {
      const logger = createLogger({ windowFlag: FLAG });
      expect(logger.debug).toBeDefined();
      expect(typeof logger.debug.log).toBe('function');
      expect(typeof logger.debug.warn).toBe('function');
      expect(typeof logger.debug.error).toBe('function');
      expect(typeof logger.setDebugEnabled).toBe('function');
      expect(typeof logger.isDebugEnabled).toBe('function');
    });

    it('should default windowFlag to __DEBUG__ when not provided', () => {
      const logger = createLogger();
      logger.setDebugEnabled(true);
      expect(logger.isDebugEnabled()).toBe(true);
      logger.setDebugEnabled(false);
    });
  });

  describe('setDebugEnabled / isDebugEnabled', () => {
    it('should be disabled by default', () => {
      const logger = createLogger({ windowFlag: FLAG });
      expect(logger.isDebugEnabled()).toBe(false);
    });

    it('should enable debug when setDebugEnabled(true)', () => {
      const logger = createLogger({ windowFlag: FLAG });
      logger.setDebugEnabled(true);
      expect(logger.isDebugEnabled()).toBe(true);
    });
  });

  describe('debug.log / debug.warn', () => {
    it('should not call @local-hosting/logger when debug is disabled', () => {
      getWindow()[FLAG] = false;
      const logger = createLogger({ windowFlag: FLAG });
      logger.debug.log('msg', 1);
      expect(pbSpy.debug).not.toHaveBeenCalled();
    });

    it('should call @local-hosting/logger debug when debug is enabled', () => {
      const logger = createLogger({ windowFlag: FLAG });
      logger.setDebugEnabled(true);
      logger.debug.log('hello', 42);
      expect(pbSpy.debug).toHaveBeenCalledWith('hello', { detail: 42 });
    });

    it('should call @local-hosting/logger warn when debug is enabled', () => {
      const logger = createLogger({ windowFlag: FLAG });
      logger.setDebugEnabled(true);
      logger.debug.warn('warn');
      expect(pbSpy.warn).toHaveBeenCalledWith('warn');
    });
  });

  describe('debug.error', () => {
    it('should always call @local-hosting/logger error regardless of debug flag', () => {
      const logger = createLogger({ windowFlag: FLAG });
      logger.debug.error('err');
      expect(pbSpy.error).toHaveBeenCalledWith('err');
      pbSpy.error.mockClear();
      logger.setDebugEnabled(true);
      logger.debug.error('err2');
      expect(pbSpy.error).toHaveBeenCalledWith('err2');
    });
  });

  describe('waystoneNotify', () => {
    it('always calls @local-hosting/logger warn even when debug flag is off', () => {
      getWindow()[FLAG] = false;
      const notify = waystoneNotify('api');
      notify.warn('rate limited', { attempt: 1 });
      expect(pbSpy.warn).toHaveBeenCalledWith('rate limited', { attempt: 1 });
    });

    it('emits console events through @local-hosting/logger event', () => {
      const notify = waystoneNotify('map');
      notify.event('map.click', { lng: -74, lat: 40.7 });
      expect(pbSpy.event).toHaveBeenCalledWith('map.click', { lng: -74, lat: 40.7 });
    });
  });

  describe('waystoneTag / scoped logger', () => {
    it('waystoneTag normalizes scope to [ws-<scope>]', () => {
      expect(waystoneTag('h3')).toBe('[ws-h3]');
      expect(waystoneTag('ws-map')).toBe('[ws-map]');
    });

    it('createWaystoneLogger emits plain msg (module tag is logger %md%)', () => {
      const logger = createWaystoneLogger('h3', { windowFlag: FLAG });
      logger.setDebugEnabled(true);
      logger.debug.log('viewport cells', 3);
      expect(pbSpy.debug).toHaveBeenCalledWith('viewport cells', { detail: 3 });
    });

    it('strips legacy [ws-*] prefixes from message text', () => {
      const logger = createWaystoneLogger('h3', { windowFlag: FLAG });
      logger.setDebugEnabled(true);
      logger.debug.log('[ws-map] already tagged');
      expect(pbSpy.debug).toHaveBeenCalledWith('already tagged');
    });

    it('strips [layer-styles] from message text', () => {
      const logger = createWaystoneLogger('layer-styles', { windowFlag: FLAG });
      logger.setDebugEnabled(true);
      logger.debug.log('[layer-styles] glow layer ADD done');
      expect(pbSpy.debug).toHaveBeenCalledWith('glow layer ADD done');
    });

    it('strips [ws-map] from message when logger has no scope', () => {
      const logger = createLogger({ windowFlag: FLAG });
      logger.setDebugEnabled(true);
      logger.debug.log('[ws-map] frozen');
      expect(pbSpy.debug).toHaveBeenCalledWith('frozen');
    });
  });
});