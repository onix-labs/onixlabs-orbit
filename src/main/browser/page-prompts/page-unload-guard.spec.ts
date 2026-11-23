import { beforeEach, describe, expect, it } from 'vitest';

import { PageUnloadGuard } from './page-unload-guard';

async function settle(): Promise<void> {
  for (let index: number = 0; index < 5; index++) {
    await Promise.resolve();
  }
}

describe('PageUnloadGuard', (): void => {
  let time: number;
  let answer: boolean;
  let asked: number;
  let guard: PageUnloadGuard;

  beforeEach((): void => {
    time = 0;
    answer = true;
    asked = 0;
    guard = new PageUnloadGuard(
      async (): Promise<boolean> => {
        asked++;
        return Promise.resolve(answer);
      },
      (): number => time,
    );
  });

  it('keeps the page while it asks, then does what was held up again and lets it through', async (): Promise<void> => {
    let closed: number = 0;
    const close: () => void = (): void => {
      closed++;
      expect(guard.blocked(close)).toBe(true);
    };
    expect(guard.blocked(close)).toBe(false);
    await settle();
    expect(asked).toBe(1);
    expect(closed).toBe(1);
  });

  it('keeps the page when the user stays', async (): Promise<void> => {
    answer = false;
    let stayed: boolean = false;
    let closed: boolean = false;
    expect(
      guard.blocked(
        (): void => {
          closed = true;
        },
        (): void => {
          stayed = true;
        },
      ),
    ).toBe(false);
    await settle();
    expect(stayed).toBe(true);
    expect(closed).toBe(false);
  });

  it('does a reload Orbit just started again', async (): Promise<void> => {
    let reloads: number = 0;
    guard.started((): void => {
      reloads++;
    });
    time = 1000;
    guard.blocked();
    await settle();
    expect(reloads).toBe(1);
  });

  it('lets a navigation the page started through when the user tries again', async (): Promise<void> => {
    guard.started((): void => undefined);
    time = 60_000;
    guard.blocked();
    await settle();
    time = 65_000;
    expect(guard.blocked()).toBe(true);
    // Only once: the next unsaved change asks again.
    expect(guard.blocked()).toBe(false);
  });

  it('asks once however often the page holds the user up meanwhile', async (): Promise<void> => {
    let release: (leave: boolean) => void = (): void => undefined;
    guard = new PageUnloadGuard(
      async (): Promise<boolean> =>
        new Promise<boolean>((resolve: (leave: boolean) => void): void => {
          asked++;
          release = resolve;
        }),
      (): number => time,
    );
    guard.blocked();
    guard.blocked();
    guard.blocked();
    expect(asked).toBe(1);
    release(false);
    await settle();
  });

  it('lets the page go no longer than a short while after Leave', async (): Promise<void> => {
    guard.blocked();
    await settle();
    time = 20_000;
    expect(guard.blocked()).toBe(false);
  });
});
