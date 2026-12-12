import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

test('adds a to-do with quick add, keeps it across a restart, and completes it', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await first.window.getByTestId('part-todos').click();
  await expect(first.window.getByTestId('todo-sidebar')).toBeVisible();
  await first.window.getByTestId('list-To-dos').click();
  const quickAdd: Locator = first.window.getByTestId('quick-add').locator('input');
  await quickAdd.fill('Call the dentist tomorrow 5pm !high #health');
  await expect(first.window.getByTestId('quick-add-preview')).toContainText('#health');
  await quickAdd.press('Enter');
  await expect(first.window.getByTestId('todo-Call the dentist')).toContainText('Tomorrow 17:00');
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await second.window.getByTestId('part-todos').click();
    await second.window.getByTestId('list-To-dos').click();
    await expect(second.window.getByTestId('todo-Call the dentist')).toBeVisible();
    // The native checkbox is visually hidden behind the box drawn for it, so click the box, as a
    // person would.
    await second.window.getByTestId('complete-Call the dentist').click();
    await expect(second.window.getByTestId('toggle-done')).toContainText('Completed (1)');
  } finally {
    await second.dispose();
  }
});

test('reminds at a to-do’s due time by default, and when quick add is told otherwise', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('list-To-dos').click();
    const quickAdd: Locator = orbit.window.getByTestId('quick-add').locator('input');
    await quickAdd.fill('Call mum tomorrow 5pm');
    await quickAdd.press('Enter');
    await quickAdd.fill('Dentist tomorrow 3pm remind me at 1');
    await quickAdd.press('Enter');

    await orbit.window.getByTestId('open-Call mum').click();
    await expect(orbit.window.getByTestId('detail-reminder').locator('input')).toHaveValue(/T17:00$/);
    await orbit.window.keyboard.press('Escape');
    await orbit.window.getByTestId('open-Dentist').click();
    await expect(orbit.window.getByTestId('detail-reminder').locator('input')).toHaveValue(/T13:00$/);
  } finally {
    await orbit.dispose();
  }
});

test('deletes a to-do with an Undo that brings it back', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('list-To-dos').click();
    const quickAdd: Locator = orbit.window.getByTestId('quick-add').locator('input');
    await quickAdd.fill('Keep me');
    await quickAdd.press('Enter');
    await orbit.window.getByTestId('open-Keep me').click();
    await orbit.window.getByTestId('detail-delete').click();
    await expect(orbit.window.getByTestId('todo-Keep me')).toHaveCount(0);
    await orbit.window.getByRole('button', { name: 'Undo' }).click();
    await expect(orbit.window.getByTestId('todo-Keep me')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('opens a to-do in the detail pane and adds a step', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('list-To-dos').click();
    const quickAdd: Locator = orbit.window.getByTestId('quick-add').locator('input');
    await quickAdd.fill('Renew passport');
    await quickAdd.press('Enter');
    await orbit.window.getByTestId('open-Renew passport').click();
    await expect(orbit.window.getByTestId('todo-detail')).toBeVisible();
    const step: Locator = orbit.window.getByTestId('detail-new-step').locator('input');
    await step.fill('Get photos');
    await step.press('Enter');
    await expect(orbit.window.getByTestId('detail-steps')).toContainText('Get photos');
    await orbit.window.keyboard.press('Escape');
    await expect(orbit.window.getByTestId('no-todo-open')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('adds a list and shows the services it can be linked to', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('new-list').click();
    const name: Locator = orbit.window.getByTestId('new-list-name').locator('input');
    await name.fill('Holiday');
    await name.press('Enter');
    await expect(orbit.window.getByTestId('todo-heading')).toHaveText('Holiday');
    await orbit.window.getByTestId('list-actions').click();
    await orbit.window.getByText('List settings and linking…').click();
    await expect(orbit.window.getByTestId('link-settings')).toContainText('one service');
    await expect(orbit.window.getByTestId('link-service')).toContainText('Apple Reminders');
  } finally {
    await orbit.dispose();
  }
});

test('chooses the list with /list in quick add, offered as it is typed', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('new-list').click();
    const name: Locator = orbit.window.getByTestId('new-list-name').locator('input');
    await name.fill('Holiday');
    await name.press('Enter');
    await orbit.window.getByTestId('list-To-dos').click();

    const quickAdd: Locator = orbit.window.getByTestId('quick-add').locator('input');
    await quickAdd.fill('Book the ferry /hol');
    await expect(orbit.window.getByTestId('list-suggestion-Holiday')).toBeVisible();
    await quickAdd.press('Tab');
    await expect(quickAdd).toHaveValue('Book the ferry /Holiday ');
    await expect(orbit.window.getByTestId('quick-add-preview')).toContainText('In Holiday');
    await quickAdd.press('Enter');

    await expect(orbit.window.getByTestId('todo-Book the ferry')).toHaveCount(0);
    await orbit.window.getByTestId('list-Holiday').click();
    await expect(orbit.window.getByTestId('todo-Book the ferry')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('opens the email a to-do was made from, after the email has been archived', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-mail').click();
    const dinner: Locator = orbit.window.getByTestId('message-row').filter({ hasText: 'Dinner on Saturday?' });
    await dinner.click();
    await orbit.window.getByTestId('create-todo').click();
    await expect(orbit.window.getByText('Added the to-do “Dinner on Saturday?”')).toBeVisible();
    await dinner.click({ modifiers: ['ControlOrMeta'] });
    await orbit.window.getByTestId('bulk-archive').click();
    await expect(dinner).toHaveCount(0);

    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('list-To-dos').click();
    await orbit.window.getByTestId('open-Dinner on Saturday?').click();
    const link: Locator = orbit.window.getByTestId('todo-source');
    await expect(link).toContainText('Dinner on Saturday?');
    await link.click();

    await expect(orbit.window.getByTestId('reading-subject')).toHaveText('Dinner on Saturday?');
  } finally {
    await orbit.dispose();
  }
});
