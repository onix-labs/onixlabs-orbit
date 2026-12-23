import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { chooseFromSidebarMenu } from './sidebar-menu';

test('loops and mutes a sound from the page menu', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/sound'));
    const page: Page = await ui.webPage('/sound');
    const sound: Locator = page.locator('#sound');
    await expect
      .poll(async (): Promise<number> => sound.evaluate((audio: HTMLAudioElement) => audio.readyState))
      .toBeGreaterThan(0);

    await sound.click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'loop-media');
    await expect.poll(async (): Promise<boolean> => sound.evaluate((audio: HTMLAudioElement) => audio.loop)).toBe(true);

    await sound.click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'mute-media');
    await expect
      .poll(async (): Promise<boolean> => sound.evaluate((audio: HTMLAudioElement) => audio.muted))
      .toBe(true);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('saves a page as a PDF from its menu, and shows the pages visited most on a new tab', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-save-'));
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    for (const [path, heading] of [
      ['/a', 'Page A'],
      ['/b', 'Page B'],
      ['/a', 'Page A'],
    ] as const) {
      await ui.go(site.url(path));
      await expect((await ui.webPage(path)).locator('h1')).toHaveText(heading);
    }
    const page: Page = await ui.webPage('/a');

    const pdf: string = join(folder, 'Page A.pdf');
    await ui.chooseInFileDialogs(pdf);
    await page.mouse.click(200, 200, { button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'save-pdf');
    await expect
      .poll(async (): Promise<string> => {
        try {
          return (await readFile(pdf)).subarray(0, 4).toString('latin1');
        } catch {
          return '';
        }
      })
      .toBe('%PDF');

    await orbit.window.getByTestId('new-tab').click();
    // One tile for each site, by its page visited most.
    await expect(orbit.window.getByTestId('top-sites')).toContainText('Page A');
    await expect(orbit.window.getByTestId('top-sites')).not.toContainText('Page B');
  } finally {
    await orbit.dispose();
    await site.stop();
    await rm(folder, { recursive: true, force: true });
  }
});

test('checks spelling in the languages chosen in Settings, else the system’s', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  const browserLanguages = async (): Promise<ReadonlyArray<string>> =>
    orbit.application.evaluate(({ session }): ReadonlyArray<string> =>
      session.fromPartition('persist:browser').getSpellCheckerLanguages(),
    );
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Browser' }).click();
    const useSystem: Locator = orbit.window.getByTestId('spelling-use-system');
    await expect(useSystem.getByRole('switch')).toBeChecked();

    // A language this build of Electron has that the system's choice didn't take.
    const before: ReadonlyArray<string> = await browserLanguages();
    const other: string =
      (
        await orbit.application.evaluate(({ session }): ReadonlyArray<string> =>
          session
            .fromPartition('persist:browser')
            .availableSpellCheckerLanguages.filter((language: string): boolean => language.startsWith('fr')),
        )
      ).find((language: string): boolean => !before.includes(language)) ?? '';
    expect(other).not.toBe('');

    await useSystem.click();
    await orbit.window.getByTestId(`spelling-language-${other}`).click();
    await expect.poll(browserLanguages).toContain(other);

    await useSystem.click();
    await expect(useSystem.getByRole('switch')).toBeChecked();
    await expect.poll(browserLanguages).not.toContain(other);
  } finally {
    await orbit.dispose();
  }
});
