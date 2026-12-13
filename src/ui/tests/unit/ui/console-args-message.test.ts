import { describe, expect, it } from 'vitest';

import { consoleArgsMessage } from '../../../utils/console-args-message';

describe('consoleArgsMessage', () => {
  it('joins arguments that cannot convert to a primitive without throwing', () => {
    const opaque = Object.create(null) as Record<string, unknown>;
    expect(() => consoleArgsMessage(['watcher callback', opaque])).not.toThrow();
    expect(consoleArgsMessage(['watcher callback', opaque])).toBe('watcher callback ');
  });

  it('keeps ordinary warning text available for snippet matching', () => {
    expect(
      consoleArgsMessage([
        "The map container element should be empty, otherwise the map's interactivity will be negatively impacted.",
      ]),
    ).toContain('map container element should be empty');
  });
});
