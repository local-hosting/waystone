/**
 * Stream a URL to disk with optional terminal progress.
 */

import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { formatBytes } from '../pipeline/log.js';
import { createProgressBar, progressEnabled } from '../cli/progress.js';

export type DownloadUrlToFileOptions = {
  label?: string;
  /** Disable progress bar for this download. */
  quiet?: boolean;
};

export type DownloadUrlToFileResult = {
  bytes: number;
  contentLength?: number;
};

export async function downloadUrlToFile(
  url: string,
  destPath: string,
  options: DownloadUrlToFileOptions = {}
): Promise<DownloadUrlToFileResult> {
  const label = options.label ?? 'download';
  const showProgress = !options.quiet && progressEnabled();

  if (!showProgress) {
    console.log(`  download: ${url}`);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download failed ${response.status} ${response.statusText} — ${url}`);
  }

  const contentLengthHeader = response.headers.get('content-length');
  const contentLength = contentLengthHeader ? Number(contentLengthHeader) : undefined;
  const total =
    contentLength !== undefined && Number.isFinite(contentLength) && contentLength > 0
      ? contentLength
      : undefined;

  const body = response.body;
  if (!body) {
    throw new Error(`download failed: empty response body — ${url}`);
  }

  const bar = showProgress ? createProgressBar({ label, total }) : null;
  let bytes = 0;

  const counter = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      bytes += chunk.length;
      bar?.tick(chunk.length);
      callback(null, chunk);
    },
  });

  try {
    await pipeline(Readable.fromWeb(body as import('stream/web').ReadableStream), counter, createWriteStream(destPath));
    bar?.done(formatBytes(bytes));
    if (!showProgress) {
      console.log(`  wrote: ${destPath} (${formatBytes(bytes)})`);
    }
    return { bytes, contentLength: total };
  } catch (error) {
    bar?.fail(error instanceof Error ? error.message : 'failed');
    throw error;
  }
}
