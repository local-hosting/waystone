import assert from "node:assert/strict";
import { existsSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const linkPath = join(repoRoot, "node_modules/@local-hosting/waystone");
const require = createRequire(join(repoRoot, "package.json"));

rmSync(linkPath, { recursive: true, force: true });
assert.equal(existsSync(join(linkPath, "package.json")), false);

await import(pathToFileURL(join(repoRoot, "vite.demo.config.js")).href);

assert.equal(
  existsSync(join(linkPath, "package.json")),
  true,
  "demo Vite config should restore the package self-link",
);

const resolved = require.resolve("@local-hosting/waystone/core/isochrone");
assert.equal(existsSync(resolved), true, resolved);
assert.match(resolved, /isochrone/);

console.log("self-package-resolve: ok");
