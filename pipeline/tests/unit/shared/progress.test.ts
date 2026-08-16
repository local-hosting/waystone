import { describe, expect, it, vi, afterEach } from 'vitest';
import { formatProgressBar, progressEnabled } from '../../../host/cli/progress.js';

describe('cli progress', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('formats determinate bar with percent and sizes', () => {
    const line = formatProgressBar({
      label: 'tiger-zcta',
      current: 50_000_000,
      total: 100_000_000,
      width: 10,
    });
    expect(line).toContain('tiger-zcta');
    expect(line).toContain('50%');
    expect(line).toContain('47.7 MB / 95.4 MB');
    expect(line).toMatch(/█{5}░{5}/);
  });

  it('formats indeterminate bar with byte count', () => {
    const line = formatProgressBar({
      label: 'fetch',
      current: 4096,
    });
    expect(line).toContain('fetch');
    expect(line).toContain('4 KB');
  });

  it('disables progress when GEO_NO_PROGRESS=1', () => {
    vi.stubEnv('GEO_NO_PROGRESS', '1');
    expect(progressEnabled()).toBe(false);
  });
});
