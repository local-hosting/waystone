#!/usr/bin/env node
/**
 * Symlink this package as node_modules/@local-hosting/waystone so dist imports resolve
 * when running export-parity-fixtures or other core scripts from source.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const waystoneRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const linkDir = path.join(waystoneRoot, "node_modules", "@local-hosting");
const linkPath = path.join(linkDir, "waystone");

fs.mkdirSync(linkDir, { recursive: true });

try {
  const stat = fs.lstatSync(linkPath);
  if (stat.isSymbolicLink() || stat.isDirectory()) {
    fs.unlinkSync(linkPath);
  }
} catch (err) {
  if (err && typeof err === "object" && "code" in err && err.code !== "ENOENT") {
    throw err;
  }
}

fs.symlinkSync(waystoneRoot, linkPath, "dir");

console.log(`@local-hosting/waystone → ${waystoneRoot}`);
