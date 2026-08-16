import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@trustbase/sdk', () => ({
  performHealthCheck: vi.fn(),
}));

import { performHealthCheck } from '@trustbase/sdk';
import {
  probeFirstHealthyPublishGateway,
  probeSyncGatewayHealth,
  resolvePublishGatewayUrlForPushAsync,
} from '../../../host/publish/gateway-discovery.js';

const mockHealthCheck = vi.mocked(performHealthCheck);

describe('gateway-discovery', () => {
  afterEach(() => {
    mockHealthCheck.mockReset();
    delete process.env.TR_HOST_URL;
    delete process.env.PLATFORM_SYNC_GATEWAY_URL;
  });

  it('probeSyncGatewayHealth uses /system/health', async () => {
    mockHealthCheck.mockResolvedValue({ isHealthy: true, responseTime: 1, score: 1 });
    await expect(probeSyncGatewayHealth('http://localhost:4000')).resolves.toBe(true);
    expect(mockHealthCheck).toHaveBeenCalledWith('http://localhost:4000', {
      timeout: 5000,
      endpoint: '/system/health',
    });
  });

  it('probeFirstHealthyPublishGateway returns first healthy manual URL', async () => {
    mockHealthCheck
      .mockResolvedValueOnce({ isHealthy: false, responseTime: 1, score: 0 })
      .mockResolvedValueOnce({ isHealthy: true, responseTime: 2, score: 1 });

    await expect(probeFirstHealthyPublishGateway()).resolves.toBe('https://sound.sync.group');
    expect(mockHealthCheck).toHaveBeenCalledTimes(2);
  });

  it('resolvePublishGatewayUrlForPushAsync prefers explicit URL without health probe', async () => {
    await expect(resolvePublishGatewayUrlForPushAsync('http://localhost:4000')).resolves.toEqual({
      url: 'http://localhost:4000',
      source: 'explicit',
    });
    expect(mockHealthCheck).not.toHaveBeenCalled();
  });

  it('resolvePublishGatewayUrlForPushAsync falls back to default when nothing is healthy', async () => {
    mockHealthCheck.mockResolvedValue({ isHealthy: false, responseTime: 1, score: 0 });
    await expect(resolvePublishGatewayUrlForPushAsync()).resolves.toEqual({
      url: 'http://localhost:4000',
      source: 'default',
    });
  });
});
