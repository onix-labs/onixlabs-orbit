/**
 * Runs an asynchronous step over items with at most `limit` running at once, keeping the order of
 * the results. Used to fetch many messages without flooding the provider.
 * @param items The items.
 * @param limit How many may run at once.
 * @param step The step.
 * @returns Returns the results, in the items' order.
 */
export async function mapWithConcurrency<TItem, TResult>(
  items: ReadonlyArray<TItem>,
  limit: number,
  step: (item: TItem) => Promise<TResult>,
): Promise<ReadonlyArray<TResult>> {
  const results: Array<TResult> = [];
  let next: number = 0;
  const worker: () => Promise<void> = async (): Promise<void> => {
    while (next < items.length) {
      const index: number = next++;
      const item: TItem | undefined = items[index];
      if (item !== undefined) {
        results[index] = await step(item);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
