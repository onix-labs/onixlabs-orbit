import { setTimeout as wait } from 'node:timers/promises';

/**
 * Waits, without holding up the event loop.
 * @param milliseconds How long.
 * @returns Returns once the time has passed.
 */
export async function sleep(milliseconds: number): Promise<void> {
  await wait(milliseconds);
}
