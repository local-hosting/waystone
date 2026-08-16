import { JWTUtils } from '@trustbase/core';
import { connectGateway } from '../src/publish/push-gateway.js';
import { ensurePlatformLocker } from '../src/publish/platform-locker.js';
import { withPublishSdk } from '../src/publish/sdk-session.js';

const gatewayUrl = process.env.PLATFORM_SYNC_GATEWAY_URL ?? 'https://sound.sync.group';

await withPublishSdk(async ({ sdk }) => {
  const locker = await ensurePlatformLocker(sdk, {
    name: 'census-catalog',
    seedSuffix: 'census',
  });
  console.log('locker.did', locker.did);
  const client = await connectGateway(sdk, gatewayUrl, {
    locker,
    platformName: 'census-catalog',
  });
  try {
    const jwt = (client as { _jwtToken?: string })._jwtToken;
    if (jwt) {
      const payload = JWTUtils.parseJWT(jwt, false).payload ?? {};
      const claims = (payload as { claims?: { lockers?: Record<string, unknown> } }).claims ?? payload;
      const lockers = (claims as { lockers?: Record<string, unknown> }).lockers;
      console.log('payload top keys', Object.keys(payload));
      console.log('nested claims.lockers', (payload as { claims?: { lockers?: unknown } }).claims?.lockers ? 'yes' : 'no');
      console.log('jwt locker claim keys', lockers ? Object.keys(lockers) : 'NONE');
      if (lockers) {
        for (const [k, v] of Object.entries(lockers)) {
          const c = v as { role?: string; signature?: string };
          console.log(' ', k.slice(-20), c.role, Boolean(c.signature));
        }
      }
    }
    const { resolveSigningIdentityForGateway, pushLockerToGateway } = await import('../src/publish/push-gateway.js');
    const signingIdentity = await resolveSigningIdentityForGateway(sdk, { locker, platformName: 'census-catalog' });
    const result = await pushLockerToGateway(client, locker, { name: 'census-catalog', claimIfNeeded: true, signingIdentity });
    console.log('push result', result);
  } finally {
    await client.disconnect();
  }
});
