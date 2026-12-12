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

    // The assistant opens on the browser agent with the page attached and the question written.
    await expect(orbit.window).toHaveURL(/\/assistant\?agent=browser$/);
    await expect(orbit.window.getByTestId('attachment-chip')).toContainText('Les comètes');
    const composer: Locator = orbit.window.getByTestId('composer').locator('textarea');
    await expect(composer).toHaveValue(/^Translate this page into .+\. Keep its headings and lists/);
    await orbit.window.getByTestId('send').click();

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

test('without an AI connection, Translate Page says so and where to set one up', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/recette'));
    await expect(ui.tabs.filter({ hasText: 'Les comètes' })).toHaveCount(1);

    // From reader view.
    await orbit.window.getByTestId('reader-toggle').click();
    await orbit.window.getByTestId('reader-translate').click();
    await expect(orbit.window.getByTestId('attachment-chip')).toContainText('Les comètes');
    const notice: Locator = orbit.window.getByTestId('agent-off');
    await expect(notice).toContainText('No AI connection is set up');
    await expect(orbit.window.getByTestId('send')).toBeDisabled();
    await orbit.window.getByTestId('set-up-connection').click();
    await expect(orbit.window).toHaveURL(/\/assistant\/connections$/);

    // From the page's own menu.
    await orbit.window.getByTestId('part-browser').click();
    const page: Page = await ui.webPage('/recette');
    await page.mouse.click(200, 200, { button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'translate-page');
    await expect(orbit.window.getByTestId('composer').locator('textarea')).toHaveValue(/^Translate this page/);
    await expect(orbit.window.getByTestId('agent-off')).toContainText('No AI connection is set up');

    // Back in the browser, the page stays; the translation isn't asked for again.
    await orbit.window.getByTestId('part-browser').click();
    await expect(orbit.window.getByTestId('reader-toggle')).toBeVisible();
    await expect(orbit.window).toHaveURL(/\/browser$/);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});
