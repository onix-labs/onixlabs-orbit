import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// A long mailbox: the pretend inbox with older mail below its usual messages, fetched a page at a
// time as the list is scrolled.

async function scrollToEnd(orbit: OrbitApp, until: Locator, rounds: number): Promise<void> {
  const area: Locator = orbit.window.locator('.mail__rows');
  for (let round: number = 0; round < rounds; round++) {
    if ((await until.count()) > 0) {
      return;
    }
    await area.evaluate((element: HTMLElement): void => {
      element.scrollTop = element.scrollHeight;
    });
    await orbit.window.waitForTimeout(150);
  }
}

test('scrolls a folder of a thousand messages down to its oldest', async (): Promise<void> => {
  test.setTimeout(180_000);
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_PRETEND_OLDER_MAIL: '1000' });
  try {
    await orbit.window.getByTestId('part-mail').click();
    await orbit.window.getByTestId('folder-inbox').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();

    const end: Locator = orbit.window.getByTestId('message-list-footer').filter({ hasText: 'all the mail' });
    await scrollToEnd(orbit, end, 400);

    await expect(end).toBeVisible();
    await orbit.window.locator('.mail__rows').evaluate((element: HTMLElement): void => {
      element.scrollTop = element.scrollHeight;
    });
    await expect(orbit.window.getByTestId('message-row').last()).toContainText('Older message 1000');
    // Each row fits the height the list draws it at.
    const clipped: boolean = await orbit.window
      .getByTestId('message-row')
      .first()
      .evaluate((row: HTMLElement): boolean => {
        const text: Element | null = row.querySelector('.row__preview');
        return text === null || text.getBoundingClientRect().bottom > row.getBoundingClientRect().bottom;
      });
    expect(clipped).toBe(false);
  } finally {
    await orbit.dispose();
  }
});

test('scrolls ten thousand rows smoothly, drawing only those on screen', async (): Promise<void> => {
  test.setTimeout(600_000);
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_PRETEND_OLDER_MAIL: '10000' });
  try {
    await orbit.window.getByTestId('part-mail').click();
    await orbit.window.getByTestId('folder-inbox').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
    const end: Locator = orbit.window.getByTestId('message-list-footer').filter({ hasText: 'all the mail' });
    await scrollToEnd(orbit, end, 3000);
    await expect(end).toBeVisible();

    expect(await orbit.window.getByTestId('message-row').count()).toBeLessThan(100);
    // Sweep from the end to the top and back, a frame at a time, timing each frame.
    const slowest: number = await orbit.window
      .locator('.mail__rows')
      .evaluate(async (area: HTMLElement): Promise<number> => {
        const frames: Array<number> = [];
        const steps: number = 120;
        let last: number = performance.now();
        for (let step: number = 0; step <= steps; step++) {
          area.scrollTop = (area.scrollHeight * (step % 2 === 0 ? step : steps - step)) / steps;
          await new Promise<void>((resolve: () => void): void => {
            requestAnimationFrame((): void => {
              resolve();
            });
          });
          const now: number = performance.now();
          frames.push(now - last);
          last = now;
        }
        frames.sort((a: number, b: number): number => a - b);
        return frames[Math.floor(frames.length * 0.95)] ?? 0;
      });
    console.log(`Ten thousand rows: 95th percentile frame ${slowest.toFixed(1)} ms`);
    expect(slowest).toBeLessThan(100);
  } finally {
    await orbit.dispose();
  }
});

test('finds mail older than anything downloaded by asking the account, with filters as chips', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_PRETEND_OLDER_MAIL: '300' });
  try {
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
    const search: Locator = orbit.window.getByTestId('mail-search').getByRole('textbox');
    await search.fill('Message 250 of');
    await search.press('Enter');
    await expect(orbit.window.getByTestId('message-row').filter({ hasText: 'Older message 250' })).toHaveCount(1);

    await orbit.window.getByTestId('search-filters-toggle').click();
    await orbit.window.getByTestId('filter-unread').click();
    await expect(orbit.window.getByTestId('message-row')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});
