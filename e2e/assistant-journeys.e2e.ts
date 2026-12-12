import { expect, type Locator, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// The assistant with the echo provider, which calls an action when told `call <action> <input>`,
// so the approval gate can be driven: approving runs the action, denying doesn't, and the rules
// never let sending or deleting run without asking.

const fakeAi: Readonly<Record<string, string>> = { ORBIT_FAKE_AI: '1' };

async function setUpMailAgent(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-assistant').click();
  await orbit.window.getByTestId('ai-nav-connections').click();
  await orbit.window.getByTestId('add-connection').click();
  await orbit.window.getByTestId('preset').locator('select').selectOption('ollama');
  await orbit.window.getByTestId('save-connection').click();
  await expect(orbit.window.getByTestId('connection-Ollama (this computer)')).toBeVisible();
  await orbit.window.getByTestId('ai-nav-agents').click();
  await orbit.window.getByTestId('enable-mail').click();
  await expect(orbit.window.getByTestId('enable-mail').getByRole('switch')).toBeChecked();
  await orbit.window.getByTestId('ai-nav-chat').click();
  await orbit.window.getByTestId('agent-picker').locator('select').selectOption('mail');
}

async function ask(orbit: OrbitApp, text: string): Promise<void> {
  await orbit.window.getByTestId('composer').locator('textarea').fill(text);
  await orbit.window.getByTestId('send').click();
}

function sendCall(subject: string): string {
  return `call mail.send-message ${JSON.stringify({
    accountId: 'account-pretend',
    to: ['ada@example.com'],
    cc: [],
    subject,
    body: 'Sent by the agent.',
    replyAll: false,
  })}`;
}

test('chats, and an agent’s send waits for approval: approved it is sent', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await setUpMailAgent(orbit);
    await ask(orbit, 'Hello there');
    await expect(orbit.window.getByTestId('message-assistant').last()).toHaveText('You said: Hello there');

    await ask(orbit, sendCall('Approved by me'));
    // The request shows in the conversation (and in the title strip's tray); approve it there.
    await expect(orbit.window.getByTestId('approval-button')).toBeVisible();
    const card: Locator = orbit.window.getByTestId('transcript').getByTestId('approval-mail.send-message');
    await expect(card).toBeVisible();
    await expect(card.getByTestId('approval-input')).toContainText('Approved by me');
    await card.getByTestId('approve-once').click();
    await expect(orbit.window.getByTestId('message-assistant').last()).toHaveText('mail.send-message succeeded.');
    await expect(orbit.window.getByTestId('approval-button')).toHaveCount(0);

    await orbit.window.getByTestId('part-mail').click();
    await orbit.window.getByTestId('folder-sent').click();
    await expect(orbit.window.getByTestId('message-row').filter({ hasText: 'Approved by me' })).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('denying an agent’s send stops it, from the tray over a web page', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);
    await setUpMailAgent(orbit);
    await ask(orbit, sendCall('Denied by me'));
    await expect(orbit.window.getByTestId('approval-button')).toBeVisible();
    // Back in the browser, the tray shows over the web page, not under it.
    await orbit.window.getByTestId('part-browser').click();
    const tray: Locator = orbit.window.getByTestId('approval-tray');
    if ((await tray.count()) === 0) {
      await orbit.window.getByTestId('approval-button').click();
    }
    await expect(tray).toBeVisible();
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webPagesOver(tray)).toEqual([]);
    await tray.getByTestId('approval-mail.send-message').getByTestId('deny').click();
    await expect(orbit.window.getByTestId('approval-button')).toHaveCount(0);
    // The page comes back once the tray has gone.
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> => ui.webPagesOver(orbit.window.locator('app-page-area')))
      .toEqual([site.url('/a')]);

    await orbit.window.getByTestId('part-assistant').click();
    await expect(orbit.window.getByTestId('message-assistant').last()).toHaveText('mail.send-message denied.');
    await orbit.window.getByTestId('part-mail').click();
    await orbit.window.getByTestId('folder-sent').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
    await expect(orbit.window.getByTestId('message-row').filter({ hasText: 'Denied by me' })).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('never lets sending or deleting run without asking', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await orbit.window.getByTestId('part-assistant').click();
    await orbit.window.getByTestId('ai-nav-rules').click();
    for (const name of ['mail.send-message', 'mail.delete-message']) {
      const rule: Locator = orbit.window.getByTestId(`rule-${name}`);
      await expect(rule).toContainText('Always asks');
      await expect(rule.locator('option[value="allow"]')).toBeDisabled();
    }
    // Asked directly, the main process refuses too.
    // Asked directly, through the window's API, the main process refuses too.
    const refused: boolean = await orbit.window.evaluate<boolean>(
      "window.orbit.ai.setPolicy({ name: 'mail.send-message', policy: 'allow' }).then(() => false, () => true)",
    );
    expect(refused).toBe(true);
    // A change that is allowed is kept.
    const reading: Locator = orbit.window.getByTestId('rule-mail.list-messages').locator('select');
    await reading.selectOption('ask');
    await orbit.window.getByTestId('ai-nav-chat').click();
    await orbit.window.getByTestId('ai-nav-rules').click();
    await expect(orbit.window.getByTestId('rule-mail.list-messages').locator('select')).toHaveValue('ask');
  } finally {
    await orbit.dispose();
  }
});

test('“summarise this” from an open email asks about that email', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await setUpMailAgent(orbit);
    await orbit.window.getByTestId('part-mail').click();
    await orbit.window.getByTestId('message-row').filter({ hasText: 'Calm interfaces' }).click();
    await expect(orbit.window.getByTestId('reading-subject')).toHaveText('Issue 142: Calm interfaces');

    // The assistant opens beside the email, rather than in place of it.
    await orbit.window.getByTestId('ask-mail').click();
    const panel: Locator = orbit.window.getByTestId('assistant-panel');
    await expect(panel).toBeVisible();
    await expect(orbit.window.getByTestId('reading-subject')).toHaveText('Issue 142: Calm interfaces');
    const chip: Locator = panel.getByTestId('attachment-chip');
    await expect(chip).toContainText('Issue 142: Calm interfaces');
    await ask(orbit, 'Summarise this');

    // The echo repeats what the model was given: the question, then the email, fenced as untrusted.
    const answer: Locator = orbit.window.getByTestId('message-assistant').last();
    await expect(answer).toContainText('You said: Summarise this');
    await expect(answer).toContainText('The user attached the email they have open');
    await expect(answer).toContainText('source=mail.read-message');
    await expect(answer).toContainText('Calm interfaces');
    await expect(orbit.window.getByTestId('message-attachment')).toContainText('Issue 142: Calm interfaces');
    await expect(chip).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('the attached item can be taken off before asking', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await setUpMailAgent(orbit);
    await orbit.window.getByTestId('part-mail').click();
    await orbit.window.getByTestId('message-row').filter({ hasText: 'Calm interfaces' }).click();
    await orbit.window.getByTestId('ask-mail').click();
    await orbit.window.getByTestId('attachment-chip').getByRole('button').click();
    await expect(orbit.window.getByTestId('attachment-chip')).toHaveCount(0);

    await ask(orbit, 'Hello there');

    await expect(orbit.window.getByTestId('message-assistant').last()).toHaveText('You said: Hello there');
    await expect(orbit.window.getByTestId('message-attachment')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});
