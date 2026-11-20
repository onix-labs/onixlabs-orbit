import type { Clock } from './clock';

/**
 * Waits a while on a clock.
 * @param clock The clock.
 * @param ms How long.
 * @returns Returns once the time has passed.
 */
export async function wait(clock: Clock, ms: number): Promise<void> {
  await new Promise<void>((resolve: () => void): void => {
    clock.schedule(resolve, ms);
  });
}
