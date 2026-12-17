import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// The echo provider stands in for every service, so the first-run setup runs end to end without a
// real AI: the key goes nowhere, and the answer repeats the question.
const fakeAi: Readonly<Record<string, string>> = { ORBIT_FAKE_AI: '1' };

test('goes from nothing to a first answer without opening Settings', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await orbit.window.getByTestId('part-assistant').click();
    const guide: Locator = orbit.window.getByTestId('setup-guide');
    await expect(guide).toBeVisible();

    await guide.getByTestId('setup-service').locator('select').selectOption('anthropic');
    await guide.getByTestId('setup-next').click();
    await guide.getByTestId('setup-key').locator('input').fill('sk-ant-e2e');
    await guide.getByTestId('setup-test').click();
    await expect(guide.getByTestId('setup-result')).toContainText('works and offers 1 models');

    await guide.getByTestId('setup-next').click();
    await expect(guide.getByTestId('setup-agent-mail')).toBeVisible();
    await guide.getByTestId('setup-enable').click();

    await guide.getByTestId('setup-agent').locator('select').selectOption('mail');
    await guide.getByTestId('setup-question').locator('textarea').fill('Hello from the setup');
    await guide.getByTestId('setup-ask').click();

    await expect(orbit.window.getByTestId('setup-guide')).toHaveCount(0);
    await expect(orbit.window.getByTestId('message-assistant')).toHaveText('You said: Hello from the setup');
    // The conversation answers with the agent's model, from the list the test found.
    await expect(orbit.window.getByTestId('model-picker').locator('select')).toHaveValue('echo');
  } finally {
    await orbit.dispose();
  }
});

test('shows a connected model’s price as unknown, and takes the price the user enters', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await orbit.window.getByTestId('part-assistant').click();
    await orbit.window.getByTestId('ai-nav-connections').click();
    await orbit.window.getByTestId('add-connection').click();
    await orbit.window.getByTestId('preset').locator('select').selectOption('xai');
    await orbit.window.getByTestId('api-key').locator('input').fill('xai-e2e');
    // A model the price table can't know, as a newly released one would be.
    await orbit.window.getByTestId('models').locator('input').fill('grok-4.7, grok-e2e-unreleased');
    await orbit.window.getByTestId('save-connection').click();
    await expect(orbit.window.getByTestId('connection-Grok (xAI)')).toBeVisible();

    await orbit.window.getByTestId('ai-nav-usage').click();
    const grok: Locator = orbit.window.getByTestId('model-price-grok-e2e-unreleased');
    await expect(grok).toContainText('Price unknown');
    await grok.getByTestId('edit-price').click();
    await grok.getByTestId('price-in').locator('input').fill('3');
    await grok.getByTestId('price-out').locator('input').fill('15');
    await grok.getByTestId('save-price').click();
    await expect(grok).toContainText('$3.00 in · $15.00 out per million tokens (your price)');
  } finally {
    await orbit.dispose();
  }
});
