#!/usr/bin/env node
/**
 * Symlink this package as node_modules/@local-hosting/waystone so dist imports resolve
 * when running export-parity-fixtures or other core scripts from source.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function ensureWaystoneSelfLink() {
  const waystoneRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const linkDir = path.join(waystoneRoot, "node_modules", "@local-hosting");
  const linkPath = path.join(linkDir, "waystone");

  fs.mkdirSync(linkDir, { recursive: true });
  fs.rmSync(linkPath, { recursive: true, force: true });
  fs.symlinkSync(waystoneRoot, linkPath, "dir");
  return waystoneRoot;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  const waystoneRoot = ensureWaystoneSelfLink();
  console.log(`@local-hosting/waystone → ${waystoneRoot}`);
}
