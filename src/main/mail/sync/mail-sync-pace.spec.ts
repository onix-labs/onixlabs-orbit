import { describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { MailSyncPace } from './mail-sync-pace';
import { SyncScheduler } from './sync-scheduler';
import { SyncTimer } from './sync-timer';

class ManualTimer extends SyncTimer {
  public readonly waits: Array<number> = [];

  public after(milliseconds: number, _run: () => void): () => void {
    this.waits.push(milliseconds);
    return (): void => undefined;
  }
}

describe('MailSyncPace', (): void => {
  function setUp(): { timer: ManualTimer; pace: MailSyncPace; clock: { at: number } } {
    const timer: ManualTimer = new ManualTimer();
    const clock: { at: number } = { at: 0 };
    const scheduler: SyncScheduler = new SyncScheduler(
      timer,
      async (): Promise<void> => Promise.resolve(),
      180_000,
      (): number => 0.5,
      createSilentLogger(),
      (): number => clock.at,
    );
    scheduler.start(180_000);
    return { timer, pace: new MailSyncPace(scheduler, (): number => clock.at), clock };
  }

  it('checks at once on coming back to a window, then about every 45 seconds', (): void => {
    const { timer, pace }: { timer: ManualTimer; pace: MailSyncPace } = setUp();

    pace.windowFocused();

    expect(timer.waits).toEqual([180_000, 45_000, 1000]);
  });

  it('checks on coming back only once in 20 seconds, however often focus moves', (): void => {
    const { timer, pace, clock }: { timer: ManualTimer; pace: MailSyncPace; clock: { at: number } } = setUp();

    pace.windowFocused();
    clock.at = 5000;
    pace.windowFocused();
    clock.at = 30_000;
    pace.windowFocused();

    expect(timer.waits.filter((wait: number): boolean => wait === 1000)).toHaveLength(2);
  });

  it('goes back to the slow pace when no window is in front, and checks on waking', (): void => {
    const { timer, pace }: { timer: ManualTimer; pace: MailSyncPace } = setUp();

    pace.windowsBlurred();
    expect(timer.waits).toEqual([180_000]);
    pace.resumed();
    expect(timer.waits.at(-1)).toBe(1000);
  });
});
