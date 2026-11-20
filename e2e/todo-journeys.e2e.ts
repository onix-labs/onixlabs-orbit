import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// Everyday to-dos in Orbit's own lists: dates, completing, reminders, repeats, lists, moving
// between them, and a JSON export brought back in.

async function openList(window: Page, name: string): Promise<void> {
  await window.getByTestId('part-todos').click();
  await window.getByTestId(`list-${name}`).click();
  await expect(window.getByTestId('todo-heading')).toHaveText(name);
}

async function quickAdd(window: Page, text: string): Promise<void> {
  const input: Locator = window.getByTestId('quick-add').locator('input');
  await input.fill(text);
  await input.press('Enter');
  await expect(input).toHaveValue('');
}

function localDate(offsetDays: number): string {
  const date: Date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month: string = String(date.getMonth() + 1).padStart(2, '0');
  const day: string = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

test('adds to-dos with dates, completes one and sets a reminder that is kept', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await openList(first.window, 'To-dos');
  await quickAdd(first.window, 'Pay rent tomorrow');
  await expect(first.window.getByTestId('todo-Pay rent')).toContainText('Tomorrow');
  await quickAdd(first.window, 'Book flights');
  await first.window.getByTestId('complete-Book flights').click();
  await expect(first.window.getByTestId('toggle-done')).toContainText('Completed (1)');
  await expect(first.window.getByTestId('todo-rows').getByTestId('todo-Book flights')).toHaveCount(0);

  await first.window.getByTestId('open-Pay rent').click();
  const reminder: Locator = first.window.getByTestId('detail-reminder').locator('input');
  await reminder.fill(`${localDate(1)}T09:00`);
  await expect(first.window.getByTestId('todo-Pay rent').getByLabel('Has a reminder')).toHaveCount(1);
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await openList(second.window, 'To-dos');
    await expect(second.window.getByTestId('todo-Pay rent').getByLabel('Has a reminder')).toHaveCount(1);
    await second.window.getByTestId('open-Pay rent').click();
    await expect(second.window.getByTestId('detail-reminder').locator('input')).toHaveValue(`${localDate(1)}T09:00`);
    await expect(second.window.getByTestId('toggle-done')).toContainText('Completed (1)');
  } finally {
    await second.dispose();
  }
});

test('completing a repeating to-do makes the next one', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openList(orbit.window, 'To-dos');
    await quickAdd(orbit.window, 'Water the plants');
    await orbit.window.getByTestId('open-Water the plants').click();
    await orbit.window.getByTestId('detail-due-date').locator('input').fill(localDate(0));
    await orbit.window.getByTestId('detail-repeat').locator('select').selectOption('daily');
    await expect(orbit.window.getByTestId('todo-Water the plants').getByLabel(/day/i)).toHaveCount(1);
    await orbit.window.keyboard.press('Escape');

    await orbit.window.getByTestId('complete-Water the plants').click();
    await expect(orbit.window.getByText(`The next one is due ${localDate(1)}.`)).toBeVisible();
    await expect(orbit.window.getByTestId('toggle-done')).toContainText('Completed (1)');
    const next: Locator = orbit.window.getByTestId('todo-rows').getByTestId('todo-Water the plants');
    await expect(next).toHaveCount(1);
    await expect(next).toContainText('Tomorrow');
  } finally {
    await orbit.dispose();
  }
});

test('makes a list and moves a to-do into it', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openList(orbit.window, 'To-dos');
    await quickAdd(orbit.window, 'Buy oat milk');
    await orbit.window.getByTestId('new-list').click();
    const name: Locator = orbit.window.getByTestId('new-list-name').locator('input');
    await name.fill('Groceries');
    await name.press('Enter');
    await expect(orbit.window.getByTestId('todo-heading')).toHaveText('Groceries');
    await expect(orbit.window.getByTestId('todos-empty')).toBeVisible();

    await openList(orbit.window, 'To-dos');
    await orbit.window.getByTestId('open-Buy oat milk').click();
    await orbit.window.getByTestId('detail-list').locator('select').selectOption({ label: 'Groceries' });
    await expect(orbit.window.getByTestId('todo-rows').getByTestId('todo-Buy oat milk')).toHaveCount(0);

    await openList(orbit.window, 'Groceries');
    await expect(orbit.window.getByTestId('todo-Buy oat milk')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('exports every list as JSON and imports it into another Orbit', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-todos-'));
  const file: string = join(folder, 'todos.json');
  const first: OrbitApp = await OrbitApp.launch();
  try {
    await openList(first.window, 'To-dos');
    await first.window.getByTestId('new-list').click();
    const name: Locator = first.window.getByTestId('new-list-name').locator('input');
    await name.fill('Holiday');
    await name.press('Enter');
    await expect(first.window.getByTestId('todo-heading')).toHaveText('Holiday');
    await quickAdd(first.window, 'Pack the tent');
    await quickAdd(first.window, 'Find the passports');
    await expect(first.window.getByTestId('todo-Find the passports')).toBeVisible();

    await new OrbitUi(first).chooseInFileDialogs(file);
    await first.window.getByTestId('transfer-menu').click();
    await first.window.getByRole('menuitem', { name: 'As JSON (everything)' }).click();
    await expect(first.window.getByText('Saved todos.json.')).toBeVisible();
    expect(await readFile(file, 'utf8')).toContain('Pack the tent');
  } finally {
    await first.dispose();
  }

  const second: OrbitApp = await OrbitApp.launch();
  try {
    await second.window.getByTestId('part-todos').click();
    await expect(second.window.getByTestId('todo-sidebar')).not.toContainText('Holiday');
    await new OrbitUi(second).chooseInFileDialogs(file);
    await second.window.getByTestId('transfer-menu').click();
    await second.window.getByRole('menuitem', { name: 'From an Orbit JSON file…' }).click();
    await expect(second.window.getByText(/^Imported \d+ to-dos into \d+ new lists?\.$/)).toBeVisible();
    await second.window.getByTestId('todo-sidebar').getByText('Holiday').first().click();
    await expect(second.window.getByTestId('todo-Pack the tent')).toBeVisible();
    await expect(second.window.getByTestId('todo-Find the passports')).toBeVisible();
  } finally {
    await second.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});
