import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { chooseFromSidebarMenu } from './sidebar-menu';

/** Goes to an address in one of Orbit's windows, and waits for its page. */
async function go(window: Page, url: string, title: string): Promise<void> {
  const address: Locator = window.getByTestId('address');
  await address.click();
  await address.fill(url);
  await address.press('Enter');
  await expect(window.locator('[data-testid^="tab-tab-"]').filter({ hasText: title })).toHaveCount(1);
}

async function openProfileSettings(window: Page): Promise<void> {
  await chooseFromSidebarMenu(window, 'part-settings');
  await window.getByRole('tab', { name: 'Browser' }).click();
  await expect(window.getByTestId('profile-settings')).toBeVisible();
}

/** Orbit's window in a profile, by the badge in its title strip. */
async function windowIn(ui: OrbitUi, profile: string): Promise<Page> {
  let found: Page | undefined = undefined;
  await expect
    .poll(
      async (): Promise<boolean> => {
        for (const window of ui.orbitWindows()) {
          const badge: Locator = window.getByTestId('profile-badge');
          if ((await badge.count()) === 1 && (await badge.innerText()).trim() === profile) {
            found = window;
          }
        }
        return found !== undefined;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  if (found === undefined) {
    throw new Error(`No window in ${profile}.`);
  }
  return found;
}

/** The cookies of the open pages at an address, one for each. */
async function cookiesAt(orbit: OrbitApp, part: string): Promise<ReadonlyArray<string>> {
  const pages: ReadonlyArray<Page> = orbit.application
    .windows()
    .filter((page: Page): boolean => !page.url().startsWith('app://') && page.url().includes(part));
  return (
    await Promise.all(pages.map(async (page: Page): Promise<string> => page.evaluate((): string => document.cookie)))
  ).sort();
}

async function profileFolders(orbit: OrbitApp): Promise<ReadonlyArray<string>> {
  return (await readdir(join(orbit.dataFolder, 'Partitions'))).filter((name: string): boolean =>
    /^browser-[0-9a-f]{8}-/.test(name),
  );
}

test('keeps two profiles apart on the same site, across a restart, and deletes one whole', async (): Promise<void> => {
  test.setTimeout(150_000);
  const site: BrowserSite = await BrowserSite.start();
  const first: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(first);
  try {
    await go(first.window, site.url('/a'), 'Page A');
    await (
      await ui.webPage('/a')
    ).evaluate((): void => {
      document.cookie = 'who=ada; max-age=3600';
    });
    // With one profile there is nothing to tell apart, so no badge.
    await expect(first.window.getByTestId('profile-badge')).toHaveCount(0);

    await openProfileSettings(first.window);
    await first.window.getByTestId('profile-new').click();
    await first.window.getByTestId('profile-name').locator('input').fill('Work');
    await first.window.getByTestId('profile-save').click();
    await first.window.getByTestId('profile-Work').getByTestId('profile-open').click();
    const work: Page = await windowIn(ui, 'Work');
    await first.window.getByTestId('settings-close').click();
    await first.window.getByTestId('part-browser').click();
    await expect(first.window.getByTestId('profile-badge')).toHaveText('Personal');

    // The same site doesn't know the visitor in the other profile, and can know them as someone else.
    await go(work, site.url('/a'), 'Page A');
    await expect.poll(async (): Promise<ReadonlyArray<string>> => cookiesAt(first, '/a')).toEqual(['', 'who=ada']);
    for (const page of first.application.windows().filter((each: Page): boolean => each.url() === site.url('/a'))) {
      await page.evaluate((): void => {
        if (document.cookie === '') {
          document.cookie = 'who=grace; max-age=3600';
        }
      });
    }
    expect(await cookiesAt(first, '/a')).toEqual(['who=ada', 'who=grace']);

    // Each history holds its own pages only.
    await go(work, site.url('/b'), 'Page B');
    await go(first.window, site.url('/c'), 'Page C');
    await go(work, 'orbit://history', 'History');
    await expect(work.getByTestId('history-page')).toContainText('Page B');
    await expect(work.getByTestId('history-page')).not.toContainText('Page C');
    await go(first.window, 'orbit://history', 'History');
    await expect(first.window.getByTestId('history-page')).toContainText('Page C');
    await expect(first.window.getByTestId('history-page')).not.toContainText('Page B');
    await go(work, site.url('/a'), 'Page A');
    await go(first.window, site.url('/a'), 'Page A');
    // The session is written a moment after each change.
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 1500);
    });
    await first.close();

    // Both windows come back, each in its own profile, still signed in as themselves.
    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    const again: OrbitUi = new OrbitUi(second);
    const personal: Page = await windowIn(again, 'Personal');
    await windowIn(again, 'Work');
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> => cookiesAt(second, '/a'), { timeout: 15_000 })
      .toEqual(['who=ada', 'who=grace']);
    expect(await profileFolders(second)).toHaveLength(1);

    // Deleting asks first, then closes its window and leaves the other profile as it was.
    await openProfileSettings(personal);
    await personal.getByTestId('profile-Work').getByTestId('profile-remove').click();
    await expect(personal.getByTestId('profile-ask-remove')).toContainText('can’t be undone');
    await personal.getByTestId('profile-confirm-remove').click();
    await expect(personal.getByTestId('profile-Work')).toHaveCount(0);
    expect(again.orbitWindows()).toHaveLength(1);
    expect(await cookiesAt(second, '/a')).toEqual(['who=ada']);
    await personal.getByTestId('settings-close').click();
    await personal.getByTestId('part-browser').click();
    await expect(personal.getByTestId('profile-badge')).toHaveCount(0);
    await second.close();

    // Nothing of it is left on the disk after the next start.
    const third: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await expect.poll(async (): Promise<ReadonlyArray<string>> => profileFolders(third)).toEqual([]);
      expect(new OrbitUi(third).orbitWindows()).toHaveLength(1);
    } finally {
      await third.dispose();
    }
  } finally {
    await site.stop();
  }
});
