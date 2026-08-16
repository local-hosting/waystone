import { describe, expect, it } from 'vitest';
import {
  collectBrowseLinks,
  parentBrowsePath,
} from '../../../host/export/view/globe-browse-panel.js';

describe('globe-browse-panel cell crosswalk', () => {
  it('lists resolution tiers from /cell/index.json', () => {
    const links = collectBrowseLinks(
      {
        version: 2,
        tiers: [
          {
            resolution: 2,
            cellCount: 165,
            index: '/cell/r2/index.json',
          },
          {
            resolution: 5,
            cellCount: 16945,
            index: '/cell/r5/index.json',
          },
        ],
      },
      '/cell'
    );

    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      href: '/cell/r2',
      label: 'r2',
      path: '/cell/r2/index.json',
      note: '165 cells',
    });
    expect(links[1]).toMatchObject({
      href: '/cell/r5',
      label: 'r5',
      note: '16945 cells',
    });
  });

  it('lists cell shards from tier index.json', () => {
    const links = collectBrowseLinks(
      {
        version: 1,
        resolution: 2,
        cellCount: 2,
        cells: [
          { id: '820c0', url: '/cell/r2/820c0', zipCount: 7 },
          { id: '820c07', url: '/cell/r2/820c07', zipCount: 8 },
        ],
      },
      '/cell/r2'
    );

    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      href: '/cell/r2/820c0',
      label: '820c0',
      note: '7 zips',
    });
    expect(links[1]).toMatchObject({
      href: '/cell/r2/820c07',
      label: '820c07',
      note: '8 zips',
    });
  });

  it('resolves parent browse paths for cell tiers and shards', () => {
    expect(parentBrowsePath('/cell/r2')).toBe('/cell');
    expect(parentBrowsePath('/cell/r2/820c0')).toBe('/cell/r2');
    expect(parentBrowsePath('/cell')).toBeNull();
  });
});
