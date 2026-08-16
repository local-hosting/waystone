/**
 * Terminal progress bars for long-running CLI work (downloads, converts).
 * Writes to stderr; disabled when not a TTY or GEO_NO_PROGRESS=1.
 */

import { formatBytes } from '../pipeline/log.js';
import { c } from '../pipeline/terminal-color.js';

export function progressEnabled(): boolean {
  if (process.env.GEO_NO_PROGRESS === '1') return false;
  return Boolean(process.stderr.isTTY);
}

export function formatProgressBar(options: {
  label: string;
  current: number;
  total?: number;
  width?: number;
}): string {
  const width = options.width ?? 28;
  const { label, current, total } = options;

  if (total !== undefined && total > 0) {
    const pct = Math.min(100, (current / total) * 100);
    const filled = Math.round((pct / 100) * width);
    const empty = Math.max(0, width - filled);
    const bar = `${'█'.repeat(filled)}${'░'.repeat(empty)}`;
    const pctText = `${pct.toFixed(0).padStart(3)}%`;
    const sizeText = c.dim(`${formatBytes(current)} / ${formatBytes(total)}`);
    return `${c.cyan(label)} ${bar} ${pctText} ${sizeText}`;
  }

  const pulse = '.'.repeat((Math.floor(Date.now() / 400) % 4)).padEnd(3);
  return `${c.cyan(label)} ${c.dim(formatBytes(current))}${pulse}`;
}

export type ProgressBar = {
  set: (current: number) => void;
  tick: (delta: number) => void;
  done: (message?: string) => void;
  fail: (message?: string) => void;
};

export function createProgressBar(options: {
  label: string;
  total?: number;
  width?: number;
}): ProgressBar {
  const enabled = progressEnabled();
  let current = 0;
  let lastRenderMs = 0;
  const minIntervalMs = 100;

  function render(finalLine?: string): void {
    if (!enabled) return;
    if (finalLine !== undefined) {
      process.stderr.write(`\r\x1b[K${finalLine}\n`);
      return;
    }
    const now = Date.now();
    if (now - lastRenderMs < minIntervalMs) return;
    lastRenderMs = now;
    process.stderr.write(
      `\r\x1b[K${formatProgressBar({ label: options.label, current, total: options.total, width: options.width })}`
    );
  }

  return {
    set(value: number) {
      current = value;
      render();
    },
    tick(delta: number) {
      current += delta;
      render();
    },
    done(message?: string) {
      if (!enabled) return;
      const suffix = message ?? (options.total ? formatBytes(current) : `${formatBytes(current)} done`);
      render(`${c.green('✓')} ${options.label} ${c.dim(suffix)}`);
    },
    fail(message?: string) {
      if (!enabled) return;
      render(`${c.red('✗')} ${options.label}${message ? ` ${message}` : ''}`);
    },
  };
}
