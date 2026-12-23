import { describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { SyncScheduler } from './sync-scheduler';
import { SyncTimer } from './sync-timer';

class ManualTimer extends SyncTimer {
  public readonly waits: Array<number> = [];
  private pending: (() => void) | undefined = undefined;

  public after(milliseconds: number, run: () => void): () => void {
    this.waits.push(milliseconds);
    this.pending = run;
    return (): void => {
      this.pending = undefined;
    };
  }

  public fire(): void {
    const run: (() => void) | undefined = this.pending;
    this.pending = undefined;
    run?.();
  }
}

describe('SyncScheduler', (): void => {
  it('syncs on the timer with jitter around the interval', async (): Promise<void> => {
    const timer: ManualTimer = new ManualTimer();
    let runs: number = 0;
    const scheduler: SyncScheduler = new SyncScheduler(
      timer,
      async (): Promise<void> => {
        runs++;
        await Promise.resolve();
      },
      100_000,
      (): number => 0.75,
      createSilentLogger(),
    );
    scheduler.start(2000);
    expect(timer.waits).toEqual([2000]);
    timer.fire();
    await scheduler.runNow();
    expect(runs).toBe(2);
    expect(timer.waits.at(-1)).toBe(110_000);
  });

  it('never runs two syncs at once, but goes round again', async (): Promise<void> => {
    let active: number = 0;
    let most: number = 0;
    let runs: number = 0;
    const scheduler: SyncScheduler = new SyncScheduler(
      new ManualTimer(),
      async (): Promise<void> => {
        active++;
        most = Math.max(most, active);
        runs++;
        await new Promise<void>((resolve: () => void): void => {
          setTimeout(resolve, 5);
        });
        active--;
      },
      1000,
      (): number => 0,
      createSilentLogger(),
    );
    await Promise.all([scheduler.runNow(), scheduler.runNow(), scheduler.runNow()]);
    expect(most).toBe(1);
    expect(runs).toBe(2);
  });

  it('keeps going after a failed sync', async (): Promise<void> => {
    const timer: ManualTimer = new ManualTimer();
    const scheduler: SyncScheduler = new SyncScheduler(
      timer,
      async (): Promise<void> => Promise.reject(new Error('offline')),
      1000,
      (): number => 0.5,
      createSilentLogger(),
    );
    scheduler.start(0);
    await scheduler.runNow();
    expect(timer.waits.at(-1)).toBe(1000);
    await scheduler.stop();
  });

  it('stops only once the sync that is running has finished', async (): Promise<void> => {
    let finished: boolean = false;
    const scheduler: SyncScheduler = new SyncScheduler(
      new ManualTimer(),
      async (): Promise<void> => {
        await new Promise<void>((resolve: () => void): void => {
          setTimeout(resolve, 5);
        });
        finished = true;
      },
      1000,
      (): number => 0,
      createSilentLogger(),
    );
    scheduler.start(0);
    const running: Promise<void> = scheduler.runNow();
    await scheduler.stop();
    expect(finished).toBe(true);
    await running;
  });

  it('wakes in time for something due sooner than the next sync', (): void => {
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

    scheduler.wakeIn(10_000);
    scheduler.wakeIn(60_000);

    expect(timer.waits).toEqual([180_000, 10_000]);
  });

  it('looks again soon when asked while a sync runs, however soon that one ends', async (): Promise<void> => {
    const timer: ManualTimer = new ManualTimer();
    const clock: { at: number } = { at: 0 };
    let finish: () => void = (): void => undefined;
    const scheduler: SyncScheduler = new SyncScheduler(
      timer,
      async (): Promise<void> =>
        new Promise<void>((resolve: () => void): void => {
          finish = resolve;
        }),
      180_000,
      (): number => 0.5,
      createSilentLogger(),
      (): number => clock.at,
    );
    scheduler.start(0);

    const quick: Promise<void> = scheduler.runNow();
    scheduler.requestSoon();
    clock.at = 400;
    finish();
    await quick;
    expect(timer.waits.at(-1)).toBe(600);

    clock.at = 1000;
    const slow: Promise<void> = scheduler.runNow();
    scheduler.requestSoon();
    clock.at = 9000;
    finish();
    await slow;
    expect(timer.waits.at(-1)).toBe(0);

    const last: Promise<void> = scheduler.runNow();
    finish();
    await last;
    expect(timer.waits.at(-1)).toBe(180_000);
  });
});
