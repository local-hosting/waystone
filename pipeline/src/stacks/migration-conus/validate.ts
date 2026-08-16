import * as fs from 'fs';
import * as path from 'path';
import { MIGRATION_BUILD } from '../../repo-paths.js';

export function validateMigrationConus(): void {
  const catalogPath = path.join(MIGRATION_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`Missing migration catalog at ${catalogPath}`);
  }
  const regionsDir = path.join(MIGRATION_BUILD, 'regions');
  if (!fs.existsSync(regionsDir)) {
    throw new Error(`Missing migration regional shards at ${regionsDir}`);
  }
}
