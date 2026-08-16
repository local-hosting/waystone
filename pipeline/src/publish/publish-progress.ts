/**
 * Throttled stderr progress for bulk Trustbase locker publish/push.
 */

export function publishProgressEnabled(): boolean {
  return process.env.PLATFORM_PUBLISH_PROGRESS !== '0';
}

export function publishProgressEvery(): number {
  const n = Number(process.env.PLATFORM_PUBLISH_PROGRESS_EVERY?.trim());
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 50;
}

export function publishVerbose(): boolean {
  const v = process.env.PLATFORM_PUBLISH_VERBOSE?.trim();
  return v === '1' || v === 'true';
}

/** In-place TTY line or throttled `console.error` for long bulk runs. */
export function reportDeliverProgress(
  label: string,
  index: number,
  total: number,
  detail: string
): void {
  if (!publishProgressEnabled()) {
    return;
  }

  const line = `[deliver] ${label} ${index + 1}/${total} ${detail}`;
  const isFinal = index + 1 >= total;

  if (process.stderr.isTTY && process.env.GEO_NO_PROGRESS !== '1') {
    process.stderr.write(`\r\x1b[K${line}`);
    if (isFinal) {
      process.stderr.write('\n');
    }
    return;
  }

  const every = publishProgressEvery();
  if (index === 0 || isFinal || (index + 1) % every === 0) {
    console.error(line);
  }
}
