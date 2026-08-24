import * as fs from 'fs';
import * as path from 'path';

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

export function isDestOlderThan(destPath: string, sourceMtimeMs: number): boolean {
  if (!fs.existsSync(destPath)) return true;
  return fs.statSync(destPath).mtimeMs < sourceMtimeMs;
}

export function writeJsonIfStale(
  filePath: string,
  data: unknown,
  sourceMtimeMs: number
): boolean {
  if (!isDestOlderThan(filePath, sourceMtimeMs)) return false;
  writeJson(filePath, data);
  return true;
}

export function writeJson(filePath: string, data: unknown): void {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(data)}\n`, 'utf8');
}

export function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

export function maxSourceMtimeMs(...paths: string[]): number {
  let max = 0;
  for (const filePath of paths) {
    if (!fs.existsSync(filePath)) continue;
    max = Math.max(max, fs.statSync(filePath).mtimeMs);
  }
  return max;
}

export function copyFileIfStale(src: string, dest: string): boolean {
  if (!fs.existsSync(src)) return false;
  const sourceMtimeMs = fs.statSync(src).mtimeMs;
  if (!isDestOlderThan(dest, sourceMtimeMs)) return false;
  copyFile(src, dest);
  return true;
}

export function copyFile(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

export function copyJsonDir(srcDir: string, destDir: string): number {
  if (!fs.existsSync(srcDir)) return 0;
  ensureDir(destDir);
  let count = 0;
  for (const name of fs.readdirSync(srcDir)) {
    if (!name.endsWith('.json')) continue;
    copyFile(path.join(srcDir, name), path.join(destDir, name));
    count++;
  }
  return count;
}
