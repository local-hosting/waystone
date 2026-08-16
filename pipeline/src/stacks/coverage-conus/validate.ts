import * as fs from 'fs';
import * as path from 'path';
import { COVERAGE_BUILD } from '../../repo-paths.js';

export function validateCoverageConus(): void {
  const catalogPath = path.join(COVERAGE_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`Missing coverage catalog at ${catalogPath}`);
  }
  const marketsDir = path.join(COVERAGE_BUILD, 'markets');
  if (!fs.existsSync(marketsDir) || fs.readdirSync(marketsDir).length === 0) {
    throw new Error(`Missing coverage DMA bundles at ${marketsDir}`);
  }
}
