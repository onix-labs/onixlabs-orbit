/**
 * Writes a cost in US dollars, marking an estimate as one.
 * @param cost The cost, or `undefined` when it is not known.
 * @param isEstimate Whether it was worked out from list prices.
 * @returns Returns the cost in words.
 */
export function formatCost(cost: number | undefined, isEstimate: boolean): string {
  if (cost === undefined) {
    return 'Not known';
  }
  const amount: string = `$${cost.toFixed(cost < 1 && cost > 0 ? 4 : 2)}`;
  return isEstimate ? `≈ ${amount} (estimate)` : amount;
}
