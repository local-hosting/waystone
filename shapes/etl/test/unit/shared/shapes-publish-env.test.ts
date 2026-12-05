import { afterEach, describe, expect, it } from 'vitest';
import {
  WAYSTONE_SHAPES_PUBLISH_ROOT_ENV_KEYS,
  shapesPublishPath,
} from '../../../src/pipeline/workspace/data-home.js';

const ENV_KEYS = [...WAYSTONE_SHAPES_PUBLISH_ROOT_ENV_KEYS];

describe('shapes publish env', () => {
  afterEach(() => {
    for (const key of ENV_KEYS) {
      delete process.env[key];
    }
  });

  it('uses WAYSTONE_SHAPES_PUBLISH_ROOT when set', () => {
    process.env.WAYSTONE_SHAPES_PUBLISH_ROOT = '/tmp/waystone-shapes-publish';
    expect(shapesPublishPath()).toBe('/tmp/waystone-shapes-publish');
  });


});
