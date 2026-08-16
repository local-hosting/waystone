/**
 * Build ZIP↔H3 index from US ZIP centroids (network fetch).
 */

import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { dirname } from 'path';
import { latLngToCell } from 'h3-js';
import { censusAdapterPaths } from './paths.js';
import { relFromRoot } from '../../../host/adapters/root.js';

const H3_RESOLUTION = 5;

const ZIP_DATA_URL =
  'https://gist.githubusercontent.com/erichurst/7882666/raw/5bdc46db47d9515269ab12ed6fb2850377fd869e/US%2520Zip%2520Codes%2520from%25202013%2520Government%2520Data';

interface ZipCentroid {
  zipcode: string;
  lat: number;
  lng: number;
}

async function fetchZipCentroids(): Promise<ZipCentroid[]> {
  const response = await fetch(ZIP_DATA_URL);
  if (!response.ok) {
    throw new Error(`ingest zip-h3: fetch failed ${response.status} ${response.statusText}`);
  }

  const lines = (await response.text()).split('\n').slice(1).filter((line) => line.trim());
  const centroids: ZipCentroid[] = [];

  for (const line of lines) {
    const parts = line.split(',');
    if (parts.length < 3) continue;

    const zipcode = parts[0].trim().padStart(5, '0');
    const lat = parseFloat(parts[1].trim());
    const lng = parseFloat(parts[2].trim());

    if (!zipcode || zipcode.length !== 5 || Number.isNaN(lat) || Number.isNaN(lng)) continue;
    if (lat < 17 || lat > 72 || lng < -180 || lng > -65) continue;

    centroids.push({ zipcode, lat, lng });
  }

  return centroids;
}

function generateH3Index(centroids: ZipCentroid[]): Record<string, string[]> {
  const index: Record<string, string[]> = {};

  for (const { zipcode, lat, lng } of centroids) {
    try {
      const h3Cell = latLngToCell(lat, lng, H3_RESOLUTION);
      if (!index[h3Cell]) index[h3Cell] = [];
      index[h3Cell].push(zipcode);
    } catch {
      // skip invalid coordinates
    }
  }

  return index;
}

function writeIndex(index: Record<string, string[]>, outputPath: string): number {
  const dir = dirname(outputPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  const json = JSON.stringify(index);
  writeFileSync(outputPath, json);
  return Buffer.byteLength(json, 'utf8');
}

export type IngestZipH3Result = {
  outputPath: string;
  cellCount: number;
  zipCount: number;
  bytes: number;
};

/** Fetch centroids and write adapters/census/data/zip-h3-index.json. */
export async function ingestZipH3Index(
  outputPath: string = censusAdapterPaths.zipH3Index
): Promise<IngestZipH3Result> {
  const centroids = await fetchZipCentroids();
  const index = generateH3Index(centroids);
  const bytes = writeIndex(index, outputPath);
  const cellCount = Object.keys(index).length;

  return {
    outputPath,
    cellCount,
    zipCount: centroids.length,
    bytes,
  };
}

