/**
 * Lets promises and zero-delay timers run, for work a test started that Angular's `whenStable`
 * does not track (a bridge call made from `ngOnInit`, an event from the preview bridge).
 * @param turns How many turns of the event loop to allow.
 */
export async function flushAsync(turns: number = 10): Promise<void> {
  for (let turn: number = 0; turn < turns; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}
