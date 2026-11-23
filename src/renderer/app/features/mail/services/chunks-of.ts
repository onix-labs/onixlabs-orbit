/**
 * Splits a list into runs of at most `size`, as the service takes a thousand messages at a time.
 * @param items The list.
 * @param size The longest run.
 * @returns Returns the runs, in order.
 */
export function chunksOf<T>(items: ReadonlyArray<T>, size: number): ReadonlyArray<ReadonlyArray<T>> {
  const runs: Array<ReadonlyArray<T>> = [];
  for (let start: number = 0; start < items.length; start += size) {
    runs.push(items.slice(start, start + size));
  }
  return runs;
}
