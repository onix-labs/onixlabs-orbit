import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// Not part of the suite: the calendar's header at several window widths, to check it stays one line
// (#60). Logs the toolbar's box at each width. Run in the container:
// `ORBIT_SHOTS=<folder> node scripts/e2e-docker.mjs -c e2e/capture.config.ts e2e/calendar-header.capture.ts`.
test('captures the calendar header at several widths', async (): Promise<void> => {
  const folder: string = process.env['ORBIT_SHOTS'] ?? 'test-results/shots';
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.setViewportSize({ width: 1440, height: 900 });
    await orbit.window.evaluate((): void => {
      history.pushState({}, '', '/calendar');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    const toolbar: Locator = orbit.window.getByTestId('calendar-toolbar');
    await expect(toolbar).toBeVisible();
    for (const view of ['week', 'month']) {
      await orbit.window.setViewportSize({ width: 1440, height: 800 });
      await orbit.window.getByTestId('calendar-title').click();
      await orbit.window.keyboard.press(view === 'week' ? 'w' : 'm');
      for (const width of [1600, 1440, 1280, 1100, 960, 800, 640]) {
        await orbit.window.setViewportSize({ width, height: 800 });
        await orbit.window.waitForTimeout(600);
        const box = await toolbar.boundingBox();
        const main = await orbit.window.locator('.calendar__main').boundingBox();
        console.log(`HEADER ${view} ${width}: toolbar ${JSON.stringify(box)} main ${JSON.stringify(main)}`);
        await orbit.window.screenshot({ path: `${folder}/header-${view}-${width}.png` });
      }
    }
  } finally {
    await orbit.dispose();
  }
});
