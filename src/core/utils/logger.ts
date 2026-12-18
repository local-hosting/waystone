/**
 * Configurable debug logger
 *
 * Emits through {@link @local-hosting/logger} in browser and Node test hosts.
 * Waystone scopes use `ws-<scope>` child module names; @local-hosting/logger renders `[ws-<scope>]` via `%md%`.
 */

import { createBrowserLogger } from '@local-hosting/logger/browser';
import type { PBLogger } from '@local-hosting/logger';
import { WAYSTONE_LOG_THEME } from './waystone-log-theme';

export interface LoggerOptions {
  windowFlag?: string;
  /** Waystone scope — binds @local-hosting/logger `module` (`ws-<scope>`); do not put tags in `msg`. */
  scope?: string;
}

export interface DebugLogger {
  log: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
  error: (message: string, ...args: unknown[]) => void;
}

export interface Logger {
  debug: DebugLogger;
  setDebugEnabled: (enabled: boolean) => void;
  isDebugEnabled: () => boolean;
}

/** Leading legacy tags in message text (stripped before emit; also selects pino `module`). */
const WAYSTONE_TAG_PREFIX = /^\[(?:ws-[^\]]+|layer-styles)\]\s*/;

const DEFAULT_MODULE = 'ws-core';

const rootPb = createBrowserLogger('waystone', {
  theme: WAYSTONE_LOG_THEME,
  layout: 'complex',
});
const pbByModule = new Map<string, PBLogger>();

function moduleNameForScope(scope: string | undefined): string {
  if (!scope) return DEFAULT_MODULE;
  return scope.startsWith('ws-') ? scope : `ws-${scope}`;
}

function legacyTagToModule(tag: string): string {
  return tag === 'layer-styles' ? 'ws-layer-styles' : tag;
}

/** If the message starts with `[ws-…]` / `[layer-styles]`, use that module and strip the tag. */
function parseLegacyTag(message: string): { module: string; text: string } | null {
  const match = message.match(/^\[(ws-[^\]]+|layer-styles)\]\s*/);
  if (!match) return null;
  return { module: legacyTagToModule(match[1]), text: message.slice(match[0].length) };
}

function resolveEmitTarget(
  scope: string | undefined,
  defaultPb: PBLogger,
  message: string,
): { pb: PBLogger; text: string } {
  const legacy = parseLegacyTag(message);
  if (legacy) {
    return { pb: pbForModule(legacy.module), text: legacy.text };
  }
  return { pb: defaultPb, text: formatWaystoneMessage(scope, message) };
}

function pbForModule(module: string): PBLogger {
  const cached = pbByModule.get(module);
  if (cached) return cached;
  const child = rootPb.child({ module });
  pbByModule.set(module, child);
  return child;
}

/** @example waystoneTag('h3') // '[ws-h3]' */
export function waystoneTag(scope: string): string {
  const normalized = scope.startsWith('ws-') ? scope : `ws-${scope}`;
  return `[${normalized}]`;
}

/** Strip a legacy `[ws-*]` prefix from `msg`; scope tag comes from @local-hosting/logger `module`. */
export function formatWaystoneMessage(scope: string | undefined, message: string): string {
  void scope;
  return message.replace(WAYSTONE_TAG_PREFIX, '');
}

function isMetaObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeMetaValue(value: unknown, seen = new WeakSet<object>(), depth = 0): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message };
  }
  if (depth >= 4) return '[MaxDepth]';
  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  if (Array.isArray(value)) {
    const items = value.slice(0, 100).map((item) => sanitizeMetaValue(item, seen, depth + 1));
    seen.delete(value);
    return items;
  }

  const tagName = (value as { tagName?: unknown }).tagName;
  if (typeof tagName === 'string') {
    const element = value as { id?: unknown; className?: unknown };
    return {
      tagName,
      id: typeof element.id === 'string' ? element.id : undefined,
      className: typeof element.className === 'string' ? element.className : undefined,
    };
  }

  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value).slice(0, 50)) {
    result[key] = sanitizeMetaValue(item, seen, depth + 1);
  }
  seen.delete(value);
  return result;
}

function emitPb(
  pb: PBLogger,
  level: 'debug' | 'warn' | 'error',
  message: string,
  args: unknown[],
): void {
  if (args.length === 0) {
    pb[level](message);
    return;
  }
  if (args.length === 1 && isMetaObject(args[0])) {
    pb[level](message, sanitizeMetaValue(args[0]) as Record<string, unknown>);
    return;
  }
  pb[level](message, {
    detail: sanitizeMetaValue(args.length === 1 ? args[0] : args),
  });
}

/** Create a waystone-scoped logger using the standard `__WAYSTONE_DEBUG__` flag. */
export function createWaystoneLogger(
  scope: string,
  options?: Omit<LoggerOptions, 'scope'>,
): Logger {
  return createLogger({
    windowFlag: '__WAYSTONE_DEBUG__',
    ...options,
    scope,
  });
}

/**
 * Operational log surface — always emits through @local-hosting/logger (not gated by `__WAYSTONE_DEBUG__`).
 */
export type WaystoneNotify = Pick<DebugLogger, 'log' | 'warn' | 'error'> & {
  /** Console event row via `@local-hosting/logger` `event` (info + event layout). */
  event: (name: string, fields?: Record<string, unknown>) => void;
};

export function waystoneNotify(scope: string): WaystoneNotify {
  const defaultPb = pbForModule(moduleNameForScope(scope));
  return {
    log(message: string, ...args: unknown[]) {
      const { pb, text } = resolveEmitTarget(scope, defaultPb, message);
      emitPb(pb, 'debug', text, args);
    },
    warn(message: string, ...args: unknown[]) {
      const { pb, text } = resolveEmitTarget(scope, defaultPb, message);
      emitPb(pb, 'warn', text, args);
    },
    error(message: string, ...args: unknown[]) {
      const { pb, text } = resolveEmitTarget(scope, defaultPb, message);
      emitPb(pb, 'error', text, args);
    },
    event(name: string, fields?: Record<string, unknown>) {
      const { pb, text } = resolveEmitTarget(scope, defaultPb, name);
      if (fields && isMetaObject(fields)) {
        pb.event(text, sanitizeMetaValue(fields) as Record<string, unknown>);
        return;
      }
      pb.event(text);
    },
  };
}

export function createLogger(options?: LoggerOptions): Logger {
  const { windowFlag = '__DEBUG__', scope } = options || {};
  const defaultPb = pbForModule(moduleNameForScope(scope));

  const isBrowser = typeof window !== 'undefined';

  let enabled =
    isBrowser && (window as unknown as Record<string, boolean | undefined>)[windowFlag] === true;

  function setDebugEnabled(value: boolean): void {
    enabled = value;
    if (isBrowser) {
      (window as unknown as Record<string, boolean>)[windowFlag] = value;
    }
  }

  function isDebugEnabled(): boolean {
    if (isBrowser) {
      const flag = (window as unknown as Record<string, boolean | undefined>)[windowFlag];
      if (flag !== undefined) {
        enabled = flag;
      }
    }
    return enabled;
  }

  const debug: DebugLogger = {
    log(message: string, ...args: unknown[]): void {
      if (!isDebugEnabled()) return;
      const { pb, text } = resolveEmitTarget(scope, defaultPb, message);
      emitPb(pb, 'debug', text, args);
    },
    warn(message: string, ...args: unknown[]): void {
      if (!isDebugEnabled()) return;
      const { pb, text } = resolveEmitTarget(scope, defaultPb, message);
      emitPb(pb, 'warn', text, args);
    },
    error(message: string, ...args: unknown[]): void {
      const { pb, text } = resolveEmitTarget(scope, defaultPb, message);
      emitPb(pb, 'error', text, args);
    },
  };

  return { debug, setDebugEnabled, isDebugEnabled };
}