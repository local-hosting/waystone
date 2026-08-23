/**
 * Consistent step logging for compile-phase handlers.
 */

import * as fs from 'fs';
import * as path from 'path';
import { GEO_PIPELINE_ROOT, PLATFORM_COMPILE_ROOT } from '../repo-paths.js';
import {
  compileStepSummary,
  formatStepLabel,
  ingestSourceSummary,
} from './order.js';
import type { IngestSourceId } from '../ingest/types.js';
import type { CompileStepId } from './types.js';
import {
  formatPhaseLabel,
  printAdapterSection,
  printSectionBox,
  printSectionDivider,
  printSuccess,
  sectionDisplayName,
} from './section-box.js';
import { c } from './terminal-color.js';

const LABEL_WIDTH = 14;
const META_WIDTH = 10;

let sectionIndex = 0;

/** Reset section dividers (call once per CLI command). */
export function resetStepSections(): void {
  sectionIndex = 0;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export type StepLogOptions = {
  /** One-line explanation shown under the step header. */
  purpose?: string;
  /** Omit the leading divider (nested sub-sections only). */
  skipDivider?: boolean;
};

export type StepLog = {
  line: (message: string) => void;
  heading: (title: string) => void;
  stat: (label: string, detail: string) => void;
  file: (label: string, filePath: string, detail?: string) => void;
  dir: (label: string, dirPath: string, filter?: (name: string) => boolean) => void;
  warn: (message: string) => void;
  done: (summary: string, next?: string) => void;
};

function padVisible(text: string, width: number): string {
  return text.length >= width ? text : text + ' '.repeat(width - text.length);
}

function formatLabel(label: string): string {
  return c.cyan(padVisible(label, LABEL_WIDTH));
}

function formatMeta(text: string): string {
  return c.dim(padVisible(text, META_WIDTH));
}

function formatPath(filePath: string): string {
  return c.green(shortPath(filePath, GEO_PIPELINE_ROOT));
}

function formatRow(label: string, meta: string, filePath: string): void {
  console.log(`  ${formatLabel(label)}${formatMeta(meta)} ${formatPath(filePath)}`);
}

/** Pipeline-level header before compile target sections. */
export function printPipelineStepHeader(stepId: string, targetIds: string[]): void {
  const summary = compileStepSummary(stepId as CompileStepId);
  const label = formatStepLabel(stepId as CompileStepId);
  printSectionBox(label, targetIds.join(', '));
  if (summary) {
    console.log(`  ${c.dim(summary)}`);
  }
  resetStepSections();
}

export function stepLog(
  stepId: string,
  targetId: string,
  options: StepLogOptions = {}
): StepLog {
  if (!options.skipDivider) {
    if (sectionIndex > 0) {
      printSectionDivider();
    }
    printAdapterSection(targetId, stepId, options.purpose);
    sectionIndex += 1;
  }

  return {
    line(message: string): void {
      console.log(`  ${c.dim(message)}`);
    },
    heading(title: string): void {
      console.log(`  ${c.bold(c.blue(title))}${c.dim(':')}`);
    },
    stat(label: string, detail: string): void {
      console.log(`  ${formatLabel(label)}${c.dim(detail)}`);
    },
    file(label: string, filePath: string, detail?: string): void {
      if (!fs.existsSync(filePath)) {
        console.log(
          `  ${formatLabel(label)}${c.red(padVisible('missing', META_WIDTH))} ${formatPath(filePath)}`
        );
        return;
      }
      const size = formatBytes(fs.statSync(filePath).size);
      const meta = detail ? `${detail} · ${size}` : size;
      formatRow(label, meta, filePath);
    },
    dir(label: string, dirPath: string, filter: (name: string) => boolean = () => true): void {
      if (!fs.existsSync(dirPath)) {
        console.log(
          `  ${formatLabel(label)}${c.red(padVisible('missing', META_WIDTH))} ${formatPath(dirPath)}`
        );
        return;
      }
      const count = fs.readdirSync(dirPath).filter(filter).length;
      formatRow(label, `${count} files`, dirPath);
    },
    warn(message: string): void {
      console.warn(`  ${c.yellow('⚠')}  ${c.yellow(message)}`);
    },
    done(summary: string, next?: string): void {
      printSuccess(summary, next);
    },
  };
}

/** Relative path when under geo-pipeline root or compile package (shorter logs). */
export function shortPath(absPath: string, rootHint?: string): string {
  if (rootHint && absPath.startsWith(rootHint)) {
    return path.relative(rootHint, absPath);
  }
  if (absPath.startsWith(GEO_PIPELINE_ROOT)) {
    return path.relative(GEO_PIPELINE_ROOT, absPath);
  }
  if (absPath.startsWith(PLATFORM_COMPILE_ROOT)) {
    return path.relative(PLATFORM_COMPILE_ROOT, absPath);
  }
  return absPath;
}

/** Ingest-phase header (runs before compile). */
export function printIngestSourceHeader(sourceId: string): void {
  const summary = ingestSourceSummary(sourceId as IngestSourceId);
  printSectionBox(sectionDisplayName(sourceId), 'ingest');
  if (summary) {
    console.log(`  ${c.dim(summary)}`);
  }
  resetStepSections();
}

export { formatPhaseLabel, printSectionBox, printSuccess, sectionDisplayName };
