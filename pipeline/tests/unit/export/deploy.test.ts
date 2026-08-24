import { describe, expect, it, vi } from 'vitest';

vi.mock('node:child_process', () => ({
  spawnSync: vi.fn(),
}));

describe('globe dist deploy', () => {
  it('runs sync, verify, then vercel --prod from cdn root by default', async () => {
    const { spawnSync } = await import('node:child_process');
    vi.mocked(spawnSync).mockReturnValue({ status: 0 } as ReturnType<typeof spawnSync>);

    const { deployShapesCdn } = await import('../../../src/export/deploy.js');
    deployShapesCdn();

    expect(spawnSync).toHaveBeenCalledTimes(3);
    expect(spawnSync).toHaveBeenCalledWith(
      'vercel',
      ['--prod', '--archive=tgz'],
      expect.objectContaining({ cwd: expect.stringMatching(/fieldwise-shapes$/), stdio: 'inherit' })
    );
  });

  it('throws when vercel exits non-zero', async () => {
    const { spawnSync } = await import('node:child_process');
    vi.mocked(spawnSync).mockImplementation((cmd) => {
      if (cmd === 'vercel') return { status: 1 } as ReturnType<typeof spawnSync>;
      return { status: 0 } as ReturnType<typeof spawnSync>;
    });

    const { deployShapesCdn } = await import('../../../src/export/deploy.js');
    expect(() => deployShapesCdn()).toThrow(/vercel exited with code 1/);
  });
});
