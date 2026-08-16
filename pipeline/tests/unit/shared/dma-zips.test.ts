import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { zipsForDmaSlug } from '../../../host/census/dma-zips.js';
import { NIELSEN_DIR, ZIP_H3_INDEX } from '../../../host/repo-paths.js';

describe('dma-zips', () => {
  it('resolves ZIPs for a DMA using native r5 zip-h3-index keys', () => {
    if (!fs.existsSync(ZIP_H3_INDEX) || !fs.existsSync(path.join(NIELSEN_DIR, 'louisville.json'))) {
      return;
    }

    const zips = zipsForDmaSlug('louisville');
    expect(zips.size).toBeGreaterThan(0);
  });
});
