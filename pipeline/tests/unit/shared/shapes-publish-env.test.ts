import { afterEach, describe, expect, it } from 'vitest';
import {
  FW_SHAPES_PUBLISH_ROOT_ENV_KEYS,
  shapesPublishPath,
} from '../../../src/pipeline/workspace/data-home.js';

const ENV_KEYS = [...FW_SHAPES_PUBLISH_ROOT_ENV_KEYS];

describe('shapes publish env', () => {
  afterEach(() => {
    for (const key of ENV_KEYS) {
      delete process.env[key];
    }
  });

  it('uses FW_SHAPES_PUBLISH_ROOT when set', () => {
    process.env.FW_SHAPES_PUBLISH_ROOT = '/tmp/fw-shapes-publish';
    expect(shapesPublishPath()).toBe('/tmp/fw-shapes-publish');
  });


});
