import { describe, expect, it } from 'vitest';
import {
  getPublishDiscoveryManualList,
  normalizeGatewayUrl,
  resolvePublishGatewayUrl,
} from '../../../host/publish/gateway-url.js';

describe('gateway-url', () => {
  it('normalizes 127.0.0.1 to localhost', () => {
    expect(normalizeGatewayUrl('http://127.0.0.1:4000/')).toBe('http://localhost:4000');
  });

  it('lists localhost and sound.sync.group for discovery', () => {
    const urls = getPublishDiscoveryManualList();
    expect(urls).toContain('http://localhost:4000');
    expect(urls).toContain('https://sound.sync.group');
  });

  it('prefers explicit gateway over env', () => {
    const prev = process.env.TR_HOST_URL;
    process.env.TR_HOST_URL = 'https://example.sync.group';
    try {
      expect(resolvePublishGatewayUrl('http://localhost:4000')).toBe('http://localhost:4000');
    } finally {
      if (prev === undefined) delete process.env.TR_HOST_URL;
      else process.env.TR_HOST_URL = prev;
    }
  });
});
