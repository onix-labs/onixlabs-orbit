import { expect, type Locator, type Page, test } from '@playwright/test';
import type { WebContents } from 'electron';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

/** Whether the page whose address contains `part` is muted, as Electron has it. */
async function isMuted(orbit: OrbitApp, part: string): Promise<boolean> {
  return orbit.application.evaluate(({ webContents }, wanted: string): boolean => {
    const page: WebContents | undefined = webContents
      .getAllWebContents()
      .find((contents: WebContents): boolean => contents.getURL().includes(wanted));
    return page?.isAudioMuted() ?? false;
  }, part);
}

test('the title strip’s media player shows the track playing and controls it from anywhere', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    const player: Locator = orbit.window.getByTestId('media-widget');
    await ui.go(site.url('/player'));
    const page: Page = await ui.webPage('/player');
    const sound: Locator = page.locator('#sound');
    await expect
      .poll(async (): Promise<number> => sound.evaluate((audio: HTMLAudioElement) => audio.readyState))
      .toBeGreaterThan(0);
    await expect(player).toBeHidden();

    await page.locator('#play').click();
    await expect(player.getByTestId('media-show')).toHaveAttribute('title', 'Quiet Song — The Testers');
    await expect(player.getByTestId('media-toggle')).toHaveAttribute('aria-label', 'Pause');
    await expect(player.getByTestId('media-next')).toBeEnabled();

    // Play and pause run on the page's own sound, which set no handlers for them.
    await player.getByTestId('media-toggle').click();
    await expect
      .poll(async (): Promise<boolean> => sound.evaluate((audio: HTMLAudioElement) => audio.paused))
      .toBe(true);
    await expect(player.getByTestId('media-toggle')).toHaveAttribute('aria-label', 'Play');
    await player.getByTestId('media-toggle').click();
    await expect
      .poll(async (): Promise<boolean> => sound.evaluate((audio: HTMLAudioElement) => audio.paused))
      .toBe(false);

    // Next and previous run the page's own Media Session handlers.
    await player.getByTestId('media-next').click();
    await expect(page.locator('#next')).toHaveText('1');
    await player.getByTestId('media-previous').click();
    await expect(page.locator('#previous')).toHaveText('1');

    await player.getByTestId('media-mute').click();
    await expect.poll(async (): Promise<boolean> => isMuted(orbit, '/player')).toBe(true);
    await expect(player.getByTestId('media-mute')).toHaveAttribute('aria-label', 'Unmute');

    // Away in Mail, the player stays in the title strip, and its title goes back to the tab.
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window).toHaveURL(/\/mail/);
    await expect(player.getByTestId('media-show')).toHaveAttribute('title', 'Quiet Song — The Testers');
    await player.getByTestId('media-mute').click();
    await expect.poll(async (): Promise<boolean> => isMuted(orbit, '/player')).toBe(false);
    await player.getByTestId('media-show').click();
    await expect(orbit.window).toHaveURL(/\/browser$/);

    // A tab gone to another site is no longer the player's.
    await ui.go(site.url('/a').replace('127.0.0.1', 'localhost'));
    await expect(player).toBeHidden();
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});
