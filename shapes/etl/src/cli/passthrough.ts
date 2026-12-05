/** Args after `--` on the CLI (ingest adapter flags). */
let stored: string[] = [];

export function setPassthroughArgs(argv: readonly string[]): void {
  const idx = argv.indexOf('--');
  stored = idx >= 0 ? argv.slice(idx + 1) : [];
}

export function passthroughArgs(): string[] {
  return stored;
}
