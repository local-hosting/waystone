/**
 * Map element debug logger — scope `ws-map` (tag from @local-hosting/logger; do not put `[ws-map]` in msg).
 */

import { createWaystoneLogger, waystoneTag } from '@local-hosting/waystone/core';

const logger = createWaystoneLogger('map');

export const { debug, setDebugEnabled, isDebugEnabled } = logger;
export { createWaystoneLogger, waystoneTag };
