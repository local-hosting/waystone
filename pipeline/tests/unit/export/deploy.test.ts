import { describe, expect, it, vi } from 'vitest';

vi.mock('node:child_process', () => ({
  spawnSync: vi.fn(),
}));

describe('globe cdn deploy', () => {
  it('runs vercel --prod from cdn root by default', async () => {
    const { spawnSync } = await import('node:child_process');
    vi.mocked(spawnSync).mockReturnValue({ status: 0 } as ReturnType<typeof spawnSync>);

    const { deployGlobeCdn } = await import('../../../host/export/deploy.js');
    deployGlobeCdn();

    expect(spawnSync).toHaveBeenCalledWith(
      'vercel',
      ['--prod', '--archive=tgz'],
      expect.objectContaining({ cwd: expect.stringMatching(/packages\/cdn\/host$/), stdio: 'inherit' })
    );
  });

  it('throws when vercel exits non-zero', async () => {
    const { spawnSync } = await import('node:child_process');
    vi.mocked(spawnSync).mockReturnValue({ status: 1 } as ReturnType<typeof spawnSync>);

    const { deployGlobeCdn } = await import('../../../host/export/deploy.js');
    expect(() => deployGlobeCdn()).toThrow(/vercel exited with code 1/);
  });
});
