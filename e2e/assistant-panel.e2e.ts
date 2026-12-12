import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// The assistant's side panel: beside the part, never under a web page, and back as it was left.

test('the assistant panel opens beside a web page, which makes room for it, and stays as left', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-e2e-'));
  let orbit: OrbitApp = await OrbitApp.launch(folder);
  try {
    let ui: OrbitUi = new OrbitUi(orbit);
    await ui.go(site.url('/a'));
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);
    const page: Locator = orbit.window.locator('app-page-area');
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webPagesOver(page)).toEqual([site.url('/a')]);

    await ui.chooseMenuItem('View', 'Show Assistant Panel');
    const panel: Locator = orbit.window.getByTestId('assistant-panel');
    await expect(panel).toBeVisible();
    // The browser agent, as the browser is the part beside it; the page moves aside for it.
    await expect(orbit.window.getByTestId('panel-agent-picker').locator('select')).toHaveValue('browser');
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webPagesOver(panel)).toEqual([]);
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webPagesOver(page)).toEqual([site.url('/a')]);

    // Wider by its edge, from the keyboard (a drag ends the same way).
    const edge: Locator = orbit.window.getByTestId('assistant-panel-edge');
    const before: string | null = await edge.getAttribute('aria-valuenow');
    await edge.focus();
    await edge.press('ArrowLeft');
    await edge.press('ArrowLeft');
    const wider: string = String(Number(before) + 32);
    await expect(edge).toHaveAttribute('aria-valuenow', wider);
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webPagesOver(panel)).toEqual([]);

    // Open, and as wide, after a restart.
    await orbit.close();
    orbit = await OrbitApp.launch(folder);
    ui = new OrbitUi(orbit);
    await expect(orbit.window.getByTestId('assistant-panel')).toBeVisible();
    await expect(orbit.window.getByTestId('assistant-panel-edge')).toHaveAttribute('aria-valuenow', wider);

    // Not over the assistant's own page; back beside the other parts.
    await orbit.window.getByTestId('part-assistant').click();
    await expect(orbit.window.getByTestId('assistant-panel')).toHaveCount(0);
    await orbit.window.getByTestId('part-notes').click();
    await expect(orbit.window.getByTestId('assistant-panel')).toBeVisible();
    await expect(orbit.window.getByTestId('panel-agent-picker').locator('select')).toHaveValue('notes');

    // The menu item puts it away again.
    await ui.chooseMenuItem('View', 'Show Assistant Panel');
    await expect(orbit.window.getByTestId('assistant-panel')).toHaveCount(0);
  } finally {
    await orbit.close();
    await rm(folder, { recursive: true, force: true });
    await site.stop();
  }
});
