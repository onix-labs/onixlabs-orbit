import { mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { chooseFromSidebarMenu } from './sidebar-menu';

/** Chooses an item of the application menu, as a click on it in the menu bar would. */
async function chooseAppMenuItem(orbit: OrbitApp, label: string): Promise<void> {
  await orbit.application.evaluate(({ Menu }, wanted: string): void => {
    const search = (items: ReadonlyArray<Electron.MenuItem>): Electron.MenuItem | undefined => {
      for (const item of items) {
        if (item.label === wanted) {
          return item;
        }
        const inner: Electron.MenuItem | undefined =
          item.submenu === undefined || item.submenu === null ? undefined : search(item.submenu.items);
        if (inner !== undefined) {
          return inner;
        }
      }
      return undefined;
    };
    const found: Electron.MenuItem | undefined = search(Menu.getApplicationMenu()?.items ?? []);
    if (found === undefined) {
      throw new Error(`There is no ${wanted} in the menu.`);
    }
    found.click();
  }, label);
}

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

test('attaches files to a to-do, keeps them across a restart, saves a copy and takes one off', async (): Promise<void> => {
  const folder: string = await realpath(await mkdtemp(join(tmpdir(), 'orbit-e2e-todo-files-')));
  const quote: string = join(folder, 'Quote.pdf');
  await writeFile(quote, '%PDF-1.4\n%%EOF\n');
  const first: OrbitApp = await OrbitApp.launch();
  await first.window.getByTestId('part-todos').click();
  await first.window.getByTestId('list-To-dos').click();
  const quickAdd: Locator = first.window.getByTestId('quick-add').locator('input');
  await quickAdd.fill('Pay the builder');
  await quickAdd.press('Enter');
  await first.window.getByTestId('open-Pay the builder').click();
  await new OrbitUi(first).chooseInFileDialogs(quote);
  await first.window.getByTestId('todo-attach').click();
  const files: Locator = first.window.getByTestId('todo-attachment');
  await expect(files).toHaveCount(1);
  await expect(files.first()).toContainText('Quote.pdf');
  await expect(files.first()).toContainText('bytes');
  await first.window.getByTestId('todo-attachments').evaluate((area: Element): void => {
    const dropped: DataTransfer = new DataTransfer();
    dropped.items.add(new File(['Kitchen plan'], 'Plan.txt', { type: 'text/plain' }));
    area.dispatchEvent(new DragEvent('drop', { dataTransfer: dropped, bubbles: true, cancelable: true }));
  });
  await expect(files).toHaveCount(2);
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await second.window.getByTestId('part-todos').click();
    await second.window.getByTestId('list-To-dos').click();
    await second.window.getByTestId('open-Pay the builder').click();
    const kept: Locator = second.window.getByTestId('todo-attachment');
    await expect(kept).toHaveCount(2);
    await expect(kept.nth(1)).toContainText('Plan.txt');

    const copy: string = join(folder, 'Plan copy.txt');
    await new OrbitUi(second).chooseInFileDialogs(copy);
    await kept.nth(1).getByTestId('todo-attachment-save').click();
    await expect.poll(async (): Promise<string> => readFile(copy, 'utf8').catch((): string => '')).toBe('Kitchen plan');

    await kept.first().getByTestId('todo-attachment-remove').click();
    await expect(kept).toHaveCount(1);
    await expect(kept.first()).toContainText('Plan.txt');
  } finally {
    await second.dispose();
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

test('adds a to-do from the small quick-add window, and the shortcut can be changed', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseAppMenuItem(orbit, 'Quick Add To-do…');
    // Orbit's pop-up windows open too, so the quick-add window is found by its page.
    const quickAddWindow = (): Page | undefined =>
      orbit.application.windows().find((page: Page): boolean => page.url().includes('/todos/quick-add'));
    await expect.poll(quickAddWindow).toBeDefined();
    const quick: Page | undefined = quickAddWindow();
    if (quick === undefined) {
      throw new Error('The quick-add window did not open.');
    }
    const line: Locator = quick.getByTestId('quick-add').locator('input');
    await expect(line).toBeFocused();
    await line.fill('Pack the charger tomorrow #trip');
    await expect(quick.getByTestId('quick-add-preview')).toContainText('#trip');
    const closed: Promise<Page> = quick.waitForEvent('close');
    await line.press('Enter');
    await closed;

    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('list-To-dos').click();
    await expect(orbit.window.getByTestId('todo-Pack the charger')).toBeVisible();

    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'To-dos' }).click();
    const keys: Locator = orbit.window.getByTestId('quick-add-shortcut-keys');
    await expect(keys).toHaveText('Ctrl+Alt+Space');
    await orbit.window.getByTestId('quick-add-shortcut-off').click();
    await expect(keys).toHaveText('Off');
    await orbit.window.getByTestId('quick-add-shortcut-default').click();
    await expect(keys).toHaveText('Ctrl+Alt+Space');
    await expect(orbit.window.getByTestId('quick-add-shortcut-problem')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});
