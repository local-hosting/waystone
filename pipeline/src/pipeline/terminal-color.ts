/** Minimal ANSI colors — respects NO_COLOR and TTY unless FORCE_COLOR is set. */

function colorEnabled(): boolean {
  if (process.env.NO_COLOR !== undefined) return false;
  if (process.env.FORCE_COLOR === '0') return false;
  if (process.env.FORCE_COLOR !== undefined) return true;
  return Boolean(process.stdout.isTTY);
}

const on = colorEnabled();

function wrap(open: string, text: string, close = '\u001b[0m'): string {
  return on ? `${open}${text}${close}` : text;
}

export const c = {
  bold: (text: string) => wrap('\u001b[1m', text),
  dim: (text: string) => wrap('\u001b[2m', text),
  cyan: (text: string) => wrap('\u001b[36m', text),
  green: (text: string) => wrap('\u001b[32m', text),
  yellow: (text: string) => wrap('\u001b[33m', text),
  magenta: (text: string) => wrap('\u001b[35m', text),
  blue: (text: string) => wrap('\u001b[34m', text),
  red: (text: string) => wrap('\u001b[31m', text),
  gray: (text: string) => wrap('\u001b[90m', text),
};
