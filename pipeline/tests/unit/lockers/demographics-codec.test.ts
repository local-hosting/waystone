import { describe, expect, it } from 'vitest';
import {
  decodeStateDemographicsEnvelope,
  encodeStateDemographicsEnvelope,
} from '../../../host/lockers/demographics-codec.js';

describe('demographics-codec', () => {
  it('round-trips state zips through protobuf+gzip envelope', () => {
    const zips = {
      '40202': {
        zip: '40202',
        medianHouseholdIncome: 45000,
        totalPopulation: 1200,
        topEthnicity: 'white',
        topEthnicityPct: 70,
        secondEthnicity: 'black',
        secondEthnicityPct: 20,
        topGeneration: '',
        secondGeneration: '',
        topLanguage: 'English',
      },
    };
    const envelope = encodeStateDemographicsEnvelope('ky', zips);
    expect(envelope.format).toBe('protobuf');
    expect(envelope.compression).toBe('gzip');
    expect(envelope.recordCount).toBe(1);
    const decoded = decodeStateDemographicsEnvelope(envelope);
    expect(decoded['40202']?.medianHouseholdIncome).toBe(45000);
    expect(decoded['40202']?.topEthnicity).toBe('white');
  });
});
