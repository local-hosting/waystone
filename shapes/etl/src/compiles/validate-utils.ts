import * as fs from 'node:fs';
import * as path from 'node:path';
import { readJson } from '../fs/io.js';

export function assertCatalogExists(buildDir: string, packageId: string): void {
  const catalogPath = path.join(buildDir, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`validate: missing ${catalogPath} — run compile first`);
  }
  const catalog = readJson<{ packageId?: string }>(catalogPath);
  if (catalog.packageId !== packageId) {
    throw new Error(
      `validate: expected packageId "${packageId}", got "${catalog.packageId ?? '(none)'}"`
    );
  }
}
