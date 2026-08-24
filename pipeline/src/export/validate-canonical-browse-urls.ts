import * as fs from 'fs';
import * as path from 'path';
import {
  canonicalizeGlobeBrowsePath,
  resolveGlobeLogicalCanonicalPath,
} from '../../../host/edge/logical-routes.js';
import { resolveShapesCdnShapeCanonicalPath } from '../../../host/edge/shape-routes.js';

export type CanonicalBrowseUrlViolation = {
  file: string;
  jsonPath: string;
  value: string;
  expected: string;
};

const BROWSE_URL_KEYS = new Set(['url', 'index', 'indexUrl', 'browseIndex']);
const EXEMPT_KEYS = new Set(['geometry', 'shardPattern']);

export function canonicalizeBrowseUrl(value: string): string | null {
  const logical = canonicalizeGlobeBrowsePath(value);
  if (logical) return logical;
  return resolveShapesCdnShapeCanonicalPath(value);
}

function shouldValidateBrowseUrl(key: string, value: string): boolean {
  if (!BROWSE_URL_KEYS.has(key)) return false;
  if (!value.startsWith('/')) return false;
  if (value.endsWith('.json')) return false;
  if (value.includes(':')) return false;
  return true;
}

export function findCanonicalBrowseUrlViolation(value: string): string | null {
  const canonical = canonicalizeBrowseUrl(value);
  if (canonical === null) return null;
  if (canonical === value) return null;
  return canonical;
}

export function collectCanonicalBrowseUrlViolations(
  value: unknown,
  context: { file: string; jsonPath: string },
  violations: CanonicalBrowseUrlViolation[] = []
): CanonicalBrowseUrlViolation[] {
  if (value === null || value === undefined) return violations;

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      collectCanonicalBrowseUrlViolations(value[i], {
        file: context.file,
        jsonPath: `${context.jsonPath}[${i}]`,
      }, violations);
    }
    return violations;
  }

  if (typeof value !== 'object') return violations;

  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const childPath = context.jsonPath ? `${context.jsonPath}.${key}` : key;
    if (EXEMPT_KEYS.has(key)) continue;

    if (typeof child === 'string' && shouldValidateBrowseUrl(key, child)) {
      const expected = findCanonicalBrowseUrlViolation(child);
      if (expected) {
        violations.push({
          file: context.file,
          jsonPath: childPath,
          value: child,
          expected,
        });
      }
    }

    collectCanonicalBrowseUrlViolations(child, {
      file: context.file,
      jsonPath: childPath,
    }, violations);
  }

  return violations;
}

function collectShortcutViolations(
  file: string,
  shortcuts: unknown
): CanonicalBrowseUrlViolation[] {
  if (!Array.isArray(shortcuts)) return [];
  const violations: CanonicalBrowseUrlViolation[] = [];
  for (const [index, entry] of shortcuts.entries()) {
    if (!entry || typeof entry !== 'object') continue;
    const destination = (entry as { destination?: unknown }).destination;
    if (typeof destination !== 'string' || !destination.startsWith('/') || destination.includes(':')) continue;
    const expected = findCanonicalBrowseUrlViolation(destination);
    if (expected) {
      violations.push({
        file,
        jsonPath: `shortcuts[${index}].destination`,
        value: destination,
        expected,
      });
    }
  }
  return violations;
}

function collectIndexJsonFiles(destRoot: string): string[] {
  const results: string[] = [];
  const skipDirs = new Set(['_view', 'node_modules', 'geohash', 'cell']);

  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (skipDirs.has(entry.name)) continue;
        walk(fullPath);
        continue;
      }
      if (entry.name === 'index.json') {
        results.push(fullPath);
      }
    }
  }

  walk(destRoot);
  return results.sort();
}

export function collectCanonicalBrowseUrlViolationsInDist(
  destRoot: string
): CanonicalBrowseUrlViolation[] {
  const violations: CanonicalBrowseUrlViolation[] = [];

  for (const filePath of collectIndexJsonFiles(destRoot)) {
    const rel = path.relative(destRoot, filePath).replace(/\\/g, '/');
    const displayPath = `/${rel}`;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
    collectCanonicalBrowseUrlViolations(raw, { file: displayPath, jsonPath: '' }, violations);
  }

  const urlsPath = path.join(destRoot, 'urls.json');
  if (fs.existsSync(urlsPath)) {
    const urls = JSON.parse(fs.readFileSync(urlsPath, 'utf8')) as { shortcuts?: unknown };
    violations.push(...collectShortcutViolations('/urls.json', urls.shortcuts));
  }

  const edgeRoutesPath = path.join(destRoot, '_edge', 'routes.json');
  if (fs.existsSync(edgeRoutesPath)) {
    const routes = JSON.parse(fs.readFileSync(edgeRoutesPath, 'utf8')) as { legacy?: unknown };
    violations.push(...collectShortcutViolations('/_edge/routes.json', routes.legacy));
  }

  return violations;
}

function canonicalizeBrowseUrlsInValue(value: unknown): number {
  let changes = 0;
  if (value === null || value === undefined) return changes;

  if (Array.isArray(value)) {
    for (const entry of value) {
      changes += canonicalizeBrowseUrlsInValue(entry);
    }
    return changes;
  }

  if (typeof value !== 'object') return changes;

  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (EXEMPT_KEYS.has(key)) continue;
    if (typeof child === 'string' && shouldValidateBrowseUrl(key, child)) {
      const canonical = canonicalizeBrowseUrl(child);
      if (canonical !== null && canonical !== child) {
        (value as Record<string, unknown>)[key] = canonical;
        changes += 1;
      }
      continue;
    }
    changes += canonicalizeBrowseUrlsInValue(child);
  }

  return changes;
}

function canonicalizeShortcutDestinations(shortcuts: unknown): number {
  if (!Array.isArray(shortcuts)) return 0;
  let changes = 0;
  for (const entry of shortcuts) {
    if (!entry || typeof entry !== 'object') continue;
    const row = entry as { destination?: unknown };
    if (typeof row.destination !== 'string' || !row.destination.startsWith('/') || row.destination.includes(':')) continue;
    const canonical = canonicalizeBrowseUrl(row.destination);
    if (canonical !== null && canonical !== row.destination) {
      row.destination = canonical;
      changes += 1;
    }
  }
  return changes;
}

export function canonicalizeBrowseUrlsInDist(destRoot: string): { files: number; changes: number } {
  let files = 0;
  let changes = 0;

  for (const filePath of collectIndexJsonFiles(destRoot)) {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
    const fileChanges = canonicalizeBrowseUrlsInValue(raw);
    if (fileChanges > 0) {
      fs.writeFileSync(filePath, `${JSON.stringify(raw)}\n`);
      files += 1;
      changes += fileChanges;
    }
  }

  const urlsPath = path.join(destRoot, 'urls.json');
  if (fs.existsSync(urlsPath)) {
    const urls = JSON.parse(fs.readFileSync(urlsPath, 'utf8')) as { shortcuts?: unknown };
    const fileChanges = canonicalizeShortcutDestinations(urls.shortcuts);
    if (fileChanges > 0) {
      fs.writeFileSync(urlsPath, `${JSON.stringify(urls)}\n`);
      files += 1;
      changes += fileChanges;
    }
  }

  const edgeRoutesPath = path.join(destRoot, '_edge', 'routes.json');
  if (fs.existsSync(edgeRoutesPath)) {
    const routes = JSON.parse(fs.readFileSync(edgeRoutesPath, 'utf8')) as { legacy?: unknown };
    const fileChanges = canonicalizeShortcutDestinations(routes.legacy);
    if (fileChanges > 0) {
      fs.writeFileSync(edgeRoutesPath, `${JSON.stringify(routes)}\n`);
      files += 1;
      changes += fileChanges;
    }
  }

  return { files, changes };
}

export function assertCanonicalBrowseUrlsInDist(destRoot: string): void {
  const violations = collectCanonicalBrowseUrlViolationsInDist(destRoot);
  if (violations.length === 0) return;

  const preview = violations
    .slice(0, 12)
    .map(
      (violation) =>
        `${violation.file} ${violation.jsonPath}: ${violation.value} -> ${violation.expected}`
    )
    .join('\n  ');
  const suffix = violations.length > 12 ? `\n  ...and ${violations.length - 12} more` : '';
  throw new Error(
    `globe dist canonical browse URL gate failed - ${violations.length} non-canonical path(s):\n  ${preview}${suffix}`
  );
}
