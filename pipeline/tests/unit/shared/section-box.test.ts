import { describe, expect, it, vi } from 'vitest';
import { printSectionBox, printSectionDivider, sectionDisplayName } from '../../../host/pipeline/section-box.js';

describe('section-box', () => {
  it('maps adapter ids to display titles', () => {
    expect(sectionDisplayName('nielsen')).toBe('Nielsen DMA');
    expect(sectionDisplayName('census')).toBe('Census');
    expect(sectionDisplayName('fcc')).toBe('FCC');
  });

  it('prints hash-box header with title and subtitle', () => {
    vi.stubEnv('NO_COLOR', '1');
    const lines: string[] = [];
    const spy = vi.spyOn(console, 'log').mockImplementation((msg: string) => {
      lines.push(msg);
    });

    printSectionBox('Nielsen DMA', 'export');

    expect(lines[0]).toBe('');
    expect(lines[1]).toBe('##############');
    expect(lines[2]).toBe('## Nielsen DMA');
    expect(lines[3]).toBe('  export');
    expect(lines[4]).toBe('##############');

    spy.mockRestore();
    vi.unstubAllEnvs();
  });

  it('prints dim divider between adapter sections', () => {
    vi.stubEnv('NO_COLOR', '1');
    const lines: string[] = [];
    const spy = vi.spyOn(console, 'log').mockImplementation((msg: string) => {
      lines.push(msg);
    });

    printSectionDivider();

    expect(lines[0]).toBe('');
    expect(lines[1]).toBe('─'.repeat(40));

    spy.mockRestore();
    vi.unstubAllEnvs();
  });
});
