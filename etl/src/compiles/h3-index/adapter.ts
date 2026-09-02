import type { CompileAdapter } from '../types.js';
import { buildH3IndexCrosswalks } from './crosswalk.js';
import { buildH3IndexCatalog } from './derive.js';
import { validateH3Index } from './validate.js';

export const h3IndexCompileAdapter: CompileAdapter = {
  targetId: 'h3-index',
  handlers: {
    crosswalk: () => buildH3IndexCrosswalks(),
    derive: () => buildH3IndexCatalog(),
    validate: validateH3Index,
  },
};
