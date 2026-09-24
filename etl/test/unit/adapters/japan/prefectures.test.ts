import { describe, expect, it } from 'vitest';
import {
  normalizeJapanPrefectureCode,
  prefectureNameFromCode,
} from '../../../../adapters/japan/prefectures.js';

describe('japan prefectures', () => {
  it('normalizes KEN codes to two-digit prefecture ids', () => {
    expect(normalizeJapanPrefectureCode('1')).toBe('01');
    expect(normalizeJapanPrefectureCode('13')).toBe('13');
    expect(normalizeJapanPrefectureCode('47')).toBe('47');
  });

  it('maps prefecture codes to English names', () => {
    expect(prefectureNameFromCode('01')).toBe('Hokkaido');
    expect(prefectureNameFromCode('13')).toBe('Tokyo');
    expect(prefectureNameFromCode('47')).toBe('Okinawa');
  });
});
