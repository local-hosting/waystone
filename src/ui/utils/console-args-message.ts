/** Join console arguments for message matching without throwing on opaque values. */
export function consoleArgsMessage(args: readonly unknown[]): string {
  return args
    .map((arg) => {
      try {
        return String(arg);
      } catch {
        return '';
      }
    })
    .join(' ');
}
