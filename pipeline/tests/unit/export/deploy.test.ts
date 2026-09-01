import { describe, expect, it, vi } from 'vitest';

vi.mock('node:child_process', () => ({
  spawnSync: vi.fn(),
}));

describe('globe dist deploy', () => {
  it('runs sync, verify, then vercel prebuilt deploy --prod from cdn root by default', async () => {
    const { spawnSync } = await import('node:child_process');
    vi.mocked(spawnSync).mockReturnValue({ status: 0 } as ReturnType<typeof spawnSync>);

    const { deployShapesCdn } = await import('../../../src/export/deploy.js');
    deployShapesCdn();

    expect(spawnSync).toHaveBeenCalledTimes(3);
    expect(spawnSync).toHaveBeenCalledWith(
      process.execPath,
      expect.arrayContaining(['--import', 'tsx', expect.stringMatching(/vercel-prebuilt-deploy\.mjs$/), '--prod']),
      expect.objectContaining({ cwd: expect.stringMatching(/fieldwise-shapes$/), stdio: 'inherit' })
    );
  });

  it('throws when vercel prebuilt deploy exits non-zero', async () => {
    const { spawnSync } = await import('node:child_process');
    vi.mocked(spawnSync).mockImplementation((_cmd, args) => {
      if (Array.isArray(args) && args.some((arg) => String(arg).includes('vercel-prebuilt-deploy.mjs'))) {
        return { status: 1 } as ReturnType<typeof spawnSync>;
      }
      return { status: 0 } as ReturnType<typeof spawnSync>;
    });

    const { deployShapesCdn } = await import('../../../src/export/deploy.js');
    expect(() => deployShapesCdn()).toThrow(/vercel prebuilt deploy exited with code 1/);
  });
});
