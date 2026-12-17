import { expect, type Locator, test } from '@playwright/test';

import { fillNoteBody } from './note-body';
import { OrbitApp } from './orbit-app';

// The assistant's limits, with the echo provider: a conversation pushed past a small limit keeps
// working and says it was shortened, and a flood of background work stops at the budget.

async function addClaude(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-assistant').click();
  await orbit.window.getByTestId('ai-nav-connections').click();
  await orbit.window.getByTestId('add-connection').click();
  // A priced service, since Ollama runs on this computer and never counts against the budget. The
  // echo provider stands in for it, so the key goes nowhere.
  await orbit.window.getByTestId('preset').locator('select').selectOption('anthropic');
  await orbit.window.getByTestId('api-key').locator('input').fill('sk-ant-e2e');
  await orbit.window.getByTestId('save-connection').click();
  await expect(orbit.window.getByTestId('connection-Claude (Anthropic)')).toBeVisible();
}

async function switchOn(orbit: OrbitApp, agent: string): Promise<void> {
  await orbit.window.getByTestId('ai-nav-agents').click();
  await orbit.window.getByTestId(`enable-${agent}`).click();
  await expect(orbit.window.getByTestId(`enable-${agent}`).getByRole('switch')).toBeChecked();
}

async function ask(orbit: OrbitApp, text: string): Promise<void> {
  await orbit.window.getByTestId('composer').locator('textarea').fill(text);
  await orbit.window.getByTestId('send').click();
  await expect(orbit.window.getByTestId('message-assistant').last()).toHaveText(`You said: ${text}`);
}

async function writeNote(orbit: OrbitApp, text: string): Promise<void> {
  await orbit.window.getByTestId('new-note').click();
  await fillNoteBody(orbit.window, text);
  await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
}

/**
 * Keeps the desktop notifications Orbit shows instead of handing them to the system, so a test can
 * see and click them.
 */
async function keepNotifications(orbit: OrbitApp): Promise<void> {
  await orbit.application.evaluate(({ Notification }): void => {
    const shown: Array<Electron.Notification> = [];
    Reflect.set(globalThis, 'orbitShownNotifications', shown);
    Notification.isSupported = (): boolean => true;
    Notification.prototype.show = function (this: Electron.Notification): void {
      shown.push(this);
    };
  });
}

async function shownNotifications(orbit: OrbitApp): Promise<ReadonlyArray<string>> {
  return orbit.application.evaluate((): ReadonlyArray<string> => {
    const shown: unknown = Reflect.get(globalThis, 'orbitShownNotifications');
    return Array.isArray(shown)
      ? shown.map((notification: unknown): string => String(Reflect.get(Object(notification), 'title')))
      : [];
  });
}

test('a conversation pushed past a small limit keeps working, and says it was shortened', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_FAKE_AI: '1', ORBIT_FAKE_AI_MESSAGE_TOKENS: '100' });
  try {
    await addClaude(orbit);
    await switchOn(orbit, 'mail');
    await orbit.window.getByTestId('ai-nav-chat').click();
    await orbit.window.getByTestId('agent-picker').locator('select').selectOption('mail');
    await ask(orbit, 'Here is the first long question about my week, with plenty of words in it.');
    await expect(orbit.window.getByTestId('conversation-shortened')).toHaveCount(0);

    await ask(orbit, 'And a second long question, about next week, with just as many words in it.');
    await ask(orbit, 'One more question, so the start no longer fits.');

    await expect(orbit.window.getByTestId('conversation-shortened')).toBeVisible();
    // Everything said is still in the conversation the user sees.
    await expect(orbit.window.getByTestId('message-user')).toHaveCount(3);
  } finally {
    await orbit.dispose();
  }
});

test('a flood of background work stops at the budget, and the pause is shown', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_FAKE_AI: '1', ORBIT_FAKE_AI_FAST_WAKE: '1' });
  try {
    await keepNotifications(orbit);
    await addClaude(orbit);
    await switchOn(orbit, 'notes');
    // A budget of one token: the first wake's one call uses it up.
    await orbit.window.getByTestId('ai-nav-usage').click();
    await orbit.window.getByTestId('budget-unit').locator('select').selectOption('tokens');
    await orbit.window.getByTestId('budget-daily').locator('input').fill('1');
    await orbit.window.getByTestId('budget-monthly').locator('input').fill('');
    await orbit.window.getByTestId('save-budget').click();
    await expect(orbit.window.getByTestId('budget-saved')).toBeVisible();
    await expect(orbit.window.getByTestId('background-spend')).toContainText('of 1 tokens');

    // Saving notes on purpose wakes the notes agent; leaving a note for the next one saves it.
    await orbit.window.getByTestId('part-notes').click();
    for (let index: number = 1; index <= 6; index++) {
      await writeNote(orbit, `# Plan ${String(index)}\n\nCall Sam on Friday.`);
    }
    await orbit.window.getByTestId('part-assistant').click();

    const spend: Locator = orbit.window.getByTestId('background-spend');
    await expect(spend).toContainText('Background agents paused', { timeout: 20_000 });
    await orbit.window.getByTestId('ai-nav-chat').click();
    await expect(orbit.window.getByTestId('background-paused')).toBeVisible();
    // What the user asks still runs.
    await orbit.window.getByTestId('agent-picker').locator('select').selectOption('notes');
    await ask(orbit, 'Still here?');
    // Wakes that would have followed are passed over: only the first ever called the AI.
    await orbit.window.waitForTimeout(3000);
    await expect(orbit.window.locator('[data-testid^="conversation-"]').filter({ hasText: 'Woken' })).toHaveCount(1);

    // The pause was told once as a desktop notification; clicking it opens Usage.
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> => shownNotifications(orbit))
      .toEqual(['Background agents paused']);
    await orbit.application.evaluate((): void => {
      const shown: unknown = Reflect.get(globalThis, 'orbitShownNotifications');
      if (Array.isArray(shown)) {
        Reflect.apply(Reflect.get(shown[0], 'emit'), shown[0], ['click']);
      }
    });
    await expect(orbit.window).toHaveURL(/\/assistant\/usage$/);
  } finally {
    await orbit.dispose();
  }
});
