/**
 * Terminal progress bars for long-running CLI work (downloads, converts).
 * Writes to stderr; disabled when not a TTY or GEO_NO_PROGRESS=1.
 */

import { formatBytes } from '../pipeline/log.js';
import { c } from '../pipeline/terminal-color.js';

export function progressEnabled(): boolean {
  if (process.env.GEO_NO_PROGRESS === '1') return false;
  if (process.env.GEO_PROGRESS === '1') return true;
  return Boolean(process.stderr.isTTY || process.stdout.isTTY);
}

export function formatProgressBar(options: {
  label: string;
  current: number;
  total?: number;
  width?: number;
  mode?: 'bytes' | 'count';
}): string {
  const width = options.width ?? 28;
  const { label, current, total, mode = 'bytes' } = options;

  if (total !== undefined && total > 0) {
    const pct = Math.min(100, (current / total) * 100);
    const filled = Math.round((pct / 100) * width);
    const empty = Math.max(0, width - filled);
    const bar = `${'█'.repeat(filled)}${'░'.repeat(empty)}`;
    const pctText = `${pct.toFixed(0).padStart(3)}%`;
    const sizeText =
      mode === 'count'
        ? c.dim(`${current.toLocaleString()} / ${total.toLocaleString()}`)
        : c.dim(`${formatBytes(current)} / ${formatBytes(total)}`);
    return `${c.cyan(label)} ${bar} ${pctText} ${sizeText}`;
  }

  const pulse = '.'.repeat(Math.floor(Date.now() / 400) % 4).padEnd(3);
  const amountText =
    mode === 'count' ? current.toLocaleString() : formatBytes(current);
  return `${c.cyan(label)} ${c.dim(amountText)}${pulse}`;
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
  mode?: 'bytes' | 'count';
}): ProgressBar {
  const enabled = progressEnabled();
  let current = 0;
  let lastRenderMs = 0;
  const minIntervalMs = 100;
  const mode = options.mode ?? 'bytes';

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
      `\r\x1b[K${formatProgressBar({
        label: options.label,
        current,
        total: options.total,
        width: options.width,
        mode,
      })}`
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
      const defaultSuffix =
        mode === 'count'
          ? options.total
            ? `${current.toLocaleString()} / ${options.total.toLocaleString()}`
            : `${current.toLocaleString()} done`
          : options.total
            ? formatBytes(current)
            : `${formatBytes(current)} done`;
      const suffix = message ?? defaultSuffix;
      render(`${c.green('✓')} ${options.label} ${c.dim(suffix)}`);
    },
    fail(message?: string) {
      if (!enabled) return;
      render(`${c.red('✗')} ${options.label}${message ? ` ${message}` : ''}`);
    },
  };
}

export type StepProgress = {
  begin: (stepName: string) => void;
  complete: (detail?: string) => void;
  skip: (stepName: string, reason?: string) => void;
  fail: (stepName: string, message?: string) => void;
  child: (options: { label: string; total?: number }) => ProgressBar;
  finish: (message?: string) => void;
};

/** Multi-step CLI progress for long builds (yarn dist). Writes completed steps as lines. */
export function createStepProgress(options: {
  label: string;
  totalSteps: number;
}): StepProgress {
  let completedSteps = 0;
  let currentStep = '';
  const enabled = progressEnabled();

  function renderHeader(): void {
    if (!enabled || !currentStep) return;
    const width = 20;
    const pct = options.totalSteps > 0 ? (completedSteps / options.totalSteps) * 100 : 0;
    const filled = Math.round((pct / 100) * width);
    const bar = `${'█'.repeat(filled)}${'░'.repeat(Math.max(0, width - filled))}`;
    const header = `${c.cyan(options.label)} ${bar} ${c.dim(
      `${completedSteps}/${options.totalSteps}`
    )} ${c.bold(currentStep)}`;
    process.stderr.write(`\r\x1b[K${header}`);
  }

  return {
    begin(stepName: string) {
      currentStep = stepName;
      renderHeader();
    },
    complete(detail?: string) {
      completedSteps = Math.min(completedSteps + 1, options.totalSteps);
      if (enabled) {
        const suffix = detail ? ` ${c.dim(detail)}` : '';
        process.stderr.write(`\r\x1b[K  ${c.green('✓')} ${currentStep}${suffix}\n`);
      }
      currentStep = '';
    },
    skip(stepName: string, reason?: string) {
      if (enabled) {
        const suffix = reason ? ` ${c.dim(reason)}` : '';
        process.stderr.write(`  ${c.dim('–')} ${stepName}${suffix}\n`);
      }
    },
    fail(stepName: string, message?: string) {
      if (enabled) {
        process.stderr.write(
          `\r\x1b[K  ${c.red('✗')} ${stepName}${message ? ` ${message}` : ''}\n`
        );
      }
      currentStep = '';
    },
    child(childOptions: { label: string; total?: number }) {
      if (enabled && currentStep) {
        process.stderr.write('\n');
      }
      return createProgressBar({
        label: childOptions.label,
        total: childOptions.total,
        mode: 'count',
      });
    },
    finish(message?: string) {
      if (!enabled) return;
      const suffix = message ?? 'done';
      process.stderr.write(
        `\r\x1b[K${c.green('✓')} ${options.label} ${c.dim(suffix)} (${completedSteps}/${options.totalSteps} steps)\n`
      );
    },
  };
}
