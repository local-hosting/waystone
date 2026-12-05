import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach } from 'vitest';

/** Register vitest teardown that removes dirs from {@link useTempDirCleanup}. */
export function useTempDirCleanup(prefix = 'waystone-test-'): (suffix?: string) => string {
  const roots: string[] = [];

  afterEach(() => {
    for (const root of roots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    roots.length = 0;
  }, 60_000);

  return (suffix = '') => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix + suffix));
    roots.push(dir);
    return dir;
  };
}
