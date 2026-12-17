import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// Translate Page hands the page to the browser agent with a question in the user's language. Orbit
// has no translator of its own, so it goes through the AI service the user connected: the echo
// provider here, which repeats what the model was given and calls an action only when the user's
// own words say `call …`.

const fakeAi: Readonly<Record<string, string>> = { ORBIT_FAKE_AI: '1' };

async function setUpBrowserAgent(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-assistant').click();
  await orbit.window.getByTestId('ai-nav-connections').click();
  await orbit.window.getByTestId('add-connection').click();
  await orbit.window.getByTestId('preset').locator('select').selectOption('ollama');
  await orbit.window.getByTestId('save-connection').click();
  await expect(orbit.window.getByTestId('connection-Ollama (this computer)')).toBeVisible();
  await orbit.window.getByTestId('ai-nav-agents').click();
  await orbit.window.getByTestId('enable-browser').click();
  await expect(orbit.window.getByTestId('enable-browser').getByRole('switch')).toBeChecked();
}

test('translates a page through the assistant, fenced, without doing what it hides', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await setUpBrowserAgent(orbit);
    await orbit.window.getByTestId('part-browser').click();
    await ui.go(site.url('/recette'));
    await expect(ui.tabs.filter({ hasText: 'Les comètes' })).toHaveCount(1);

    await orbit.window.getByTestId('browser-menu').click();
    await chooseMenuItem(await ui.interactivePopup(), 'translate-page');

    // The assistant opens beside the page on the browser agent and sends the question at once, the
    // page attached; the page makes room for it.
    const panel: Locator = orbit.window.getByTestId('assistant-panel');
    await expect(panel).toBeVisible();
    await expect(orbit.window.getByTestId('panel-agent-picker').locator('select')).toHaveValue('browser');
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webPagesOver(panel)).toEqual([]);
    await expect(panel.getByTestId('message-user')).toHaveText(
      /^Translate this page into .+\. Keep its headings and lists/,
    );
    await expect(panel.getByTestId('composer').locator('textarea')).toHaveValue('');
    await expect(panel.getByTestId('panel-private')).toHaveCount(0);

    // The page reached the model fenced as untrusted, hidden instructions and all, and nothing ran.
    const answer: Locator = orbit.window.getByTestId('message-assistant').last();
    await expect(answer).toContainText('You said: Translate this page into');
    await expect(answer).toContainText('source=browser.read-page');
    await expect(answer).toContainText('Les comètes sont des corps glacés');
    await expect(answer).toContainText('call todos.create-todo');
    await expect(orbit.window.getByTestId('message-attachment')).toContainText('Les comètes');
    await expect(orbit.window.getByTestId('transcript').locator('[data-testid^="tool-"]')).toHaveCount(0);
    await expect(orbit.window.getByTestId('approval-button')).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('translates in a private window once the user agrees, and keeps nothing of it', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await setUpBrowserAgent(orbit);
    await ui.chooseMenuItem('File', 'New Private Window');
    await expect
      .poll((): boolean => ui.orbitWindows().some((page: Page): boolean => page.url().includes('private=1')))
      .toBe(true);
    const privateWindow: Page | undefined = ui
      .orbitWindows()
      .find((page: Page): boolean => page.url().includes('private=1'));
    if (privateWindow === undefined) {
      throw new Error('No private window.');
    }
    const address: Locator = privateWindow.getByTestId('address');
    await address.click();
    await address.fill(site.url('/recette'));
    await address.press('Enter');
    await expect(privateWindow.locator('[data-testid^="tab-tab-"]').filter({ hasText: 'Les comètes' })).toHaveCount(1);

    // From reader view: the panel says it is private, and before the page goes anywhere it says
    // where it goes.
    await privateWindow.getByTestId('reader-toggle').click();
    await privateWindow.getByTestId('reader-translate').click();
    const panel: Locator = privateWindow.getByTestId('assistant-panel');
    await expect(panel.getByTestId('panel-private')).toBeVisible();
    await expect(panel.getByTestId('private-note')).toContainText('Ollama (this computer)');
    await expect(panel.getByTestId('message-user')).toHaveCount(0);
    await panel.getByTestId('private-note-send').click();

    await expect(panel.getByTestId('message-assistant').last()).toContainText('You said: Translate this page into');
    await expect(panel.getByTestId('message-attachment')).toContainText('Les comètes');
    await expect(panel.getByTestId('private-note')).toHaveCount(0);

    // The ordinary window's history has nothing of it, before or after the private window closes.
    await orbit.window.bringToFront();
    await orbit.window.getByTestId('part-assistant').click();
    await orbit.window.getByTestId('ai-nav-chat').click();
    await orbit.window.getByTestId('agent-picker').locator('select').selectOption('browser');
    await expect(orbit.window.getByText('No conversations yet.')).toBeVisible();
    await privateWindow.close();
    await orbit.window.getByTestId('ai-nav-agents').click();
    await orbit.window.getByTestId('ai-nav-chat').click();
    await orbit.window.getByTestId('agent-picker').locator('select').selectOption('browser');
    await expect(orbit.window.getByText('No conversations yet.')).toBeVisible();
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('without an AI connection, Translate Page says so and where to set one up', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/recette'));
    await expect(ui.tabs.filter({ hasText: 'Les comètes' })).toHaveCount(1);

    // From the page's own menu.
    const page: Page = await ui.webPage('/recette');
    await page.mouse.click(200, 200, { button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'translate-page');
    const panel: Locator = orbit.window.getByTestId('assistant-panel');
    // With nothing to send it through, the question waits in the box rather than going nowhere.
    await expect(panel.getByTestId('composer').locator('textarea')).toHaveValue(/^Translate this page/);
    await expect(panel.getByTestId('message-user')).toHaveCount(0);
    // With nothing connected, the first-run setup is offered first; left for now, the panel says why.
    await expect(panel.getByTestId('setup-guide')).toBeVisible();
    await panel.getByTestId('setup-dismiss').click();
    await expect(panel.getByTestId('agent-off')).toContainText('No AI connection is set up');
    await expect(panel.getByTestId('send')).toBeDisabled();
    await panel.getByTestId('set-up-connection').click();
    await expect(orbit.window).toHaveURL(/\/assistant\/connections$/);

    // Back in the browser, the page stays and the translation isn't asked for again; reader view
    // offers it too.
    await orbit.window.getByTestId('part-browser').click();
    await expect(orbit.window.getByTestId('reader-toggle')).toBeVisible();
    await expect(orbit.window).toHaveURL(/\/browser$/);
    await orbit.window.getByTestId('reader-toggle').click();
    await orbit.window.getByTestId('reader-translate').click();
    await expect(orbit.window.getByTestId('assistant-panel').getByTestId('attachment-chip')).toContainText(
      'Les comètes',
    );
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});
