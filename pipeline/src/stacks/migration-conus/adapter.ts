import type { StackCompileAdapter } from '../types.js';
import { extractMigrationConus } from './extract.js';
import { buildMigrationConus } from './shard.js';
import { validateMigrationConus } from './validate.js';

export const migrationConusCompileAdapter: StackCompileAdapter = {
  stackId: 'migration-conus',
  handlers: {
    extract: () => extractMigrationConus(),
    shard: () => buildMigrationConus(),
    validate: validateMigrationConus,
  },
};
