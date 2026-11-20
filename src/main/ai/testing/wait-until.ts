/**
 * Lets queued work run until a condition holds, for tests of work that runs in the background.
 * @param condition The condition.
 * @param turns How many turns of the event loop to allow.
 */
export async function waitUntil(condition: () => boolean, turns: number = 500): Promise<void> {
  for (let turn: number = 0; turn < turns; turn++) {
    if (condition()) {
      return;
    }
    await new Promise<void>((resolve: () => void): void => {
      setImmediate(resolve);
    });
  }
  throw new Error('The condition never held.');
}
