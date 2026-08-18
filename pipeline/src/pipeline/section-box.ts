/**
 * Giant hash-box section headers for CLI output.
 */

import { c } from './terminal-color.js';

const MIN_WIDTH = 10;
const HASH = '#';
const DIVIDER_WIDTH = 40;
const DIVIDER_CHAR = '─';

export const SECTION_DISPLAY_NAMES: Record<string, string> = {
  census: 'Census',
  nielsen: 'Nielsen DMA',
  fcc: 'FCC',
  'us-geo-index': 'Georef CONUS',
  'demographics-conus': 'Demographics CONUS',
  'platform-geo': 'Platform Geo',
  globe: 'Globe CDN',
  lockers: 'Trustbase Lockers',
  pipeline: 'Geo Pipeline',
  clean: 'Clean',
};

export function sectionDisplayName(key: string): string {
  return SECTION_DISPLAY_NAMES[key] ?? key;
}

export function formatPhaseLabel(phase: string): string {
  return phase.replace(/-/g, ' ');
}

/** Print a hash-box section header (respects NO_COLOR via terminal-color). */
export function printSectionBox(title: string, subtitle?: string): void {
  const titleLine = `## ${title}`;
  const width = Math.max(MIN_WIDTH, titleLine.length);
  const border = HASH.repeat(width);

  console.log('');
  console.log(c.yellow(border));
  console.log(c.bold(c.cyan(titleLine)));
  if (subtitle) {
    console.log(`  ${c.dim(subtitle)}`);
  }
  console.log(c.yellow(border));
}

/** Dim rule between adapter sections (hash boxes above/below). */
export function printSectionDivider(): void {
  console.log('');
  console.log(c.dim(DIVIDER_CHAR.repeat(DIVIDER_WIDTH)));
}

const DETAIL_LABEL_WIDTH = 14;

/** Indented detail line under a section box (not a nested hash box). */
export function printSectionDetail(label: string, detail: string, dest?: string): void {
  const padded = label.padEnd(DETAIL_LABEL_WIDTH);
  console.log(`  ${c.cyan(padded)}${c.dim(detail)}`);
  if (dest) {
    console.log(`  ${' '.repeat(DETAIL_LABEL_WIDTH)}${c.dim('→')} ${c.green(dest)}`);
  }
}

export function printAdapterSection(
  adapterId: string,
  phase: string,
  purpose?: string
): void {
  const subtitle = formatPhaseLabel(phase);
  printSectionBox(sectionDisplayName(adapterId), subtitle);
  if (purpose) {
    console.log(`  ${c.dim(purpose)}`);
  }
}

export function printSuccess(message: string, next?: string): void {
  const nextHint = next ? `  ${c.dim('→')} ${c.cyan(next)}` : '';
  console.log(`${c.green('✅')} ${c.green(message)}${nextHint}`);
}
