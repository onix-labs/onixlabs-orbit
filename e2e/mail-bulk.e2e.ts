import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// Acting on many messages at once, filing them, and the fuller shortcuts, against the pretend inbox.

async function openMail(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-mail').click();
  await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
}

function row(orbit: OrbitApp, text: string): Locator {
  return orbit.window.getByTestId('message-row').filter({ hasText: text });
}

function folder(orbit: OrbitApp, name: string): Locator {
  return orbit.window.locator(`[data-folder="${name}"]`);
}

test('selects with Command-click and Shift-click, archives them together, and undoes it', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click({ modifiers: ['ControlOrMeta'] });
    await row(orbit, 'Your order #PP-55102 has shipped').click({ modifiers: ['ControlOrMeta'] });
    await expect(orbit.window.getByTestId('bulk-count')).toHaveText('2 messages selected');
    await orbit.window.getByTestId('bulk-archive').click();

    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(0);
    await expect(row(orbit, 'Your order #PP-55102 has shipped')).toHaveCount(0);
    await expect(orbit.window.getByTestId('bulk-bar')).toHaveCount(0);

    await orbit.window.getByRole('button', { name: 'Undo' }).click();
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(1);
    await expect(row(orbit, 'Your order #PP-55102 has shipped')).toHaveCount(1);

    const rows: Locator = orbit.window.getByTestId('message-row');
    await rows.nth(0).click({ modifiers: ['ControlOrMeta'] });
    await rows.nth(3).click({ modifiers: ['Shift'] });
    await expect(orbit.window.getByTestId('bulk-count')).toContainText('selected');
    await expect(orbit.window.locator('[data-testid="message-row"][data-checked]')).toHaveCount(4);
    await orbit.window.locator('body').press('Escape');
    await expect(orbit.window.getByTestId('bulk-bar')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('selects everything with Command-A and marks it read', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.locator('body').press('ControlOrMeta+a');
    const count: number = await orbit.window.getByTestId('message-row').count();
    await expect(orbit.window.locator('[data-testid="message-row"][data-checked]')).toHaveCount(count);
    await orbit.window.getByTestId('bulk-read').click();
    await expect(orbit.window.getByTestId('message-row').locator('[aria-label="Unread"]')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('moves a message with V and the folder picker, and Z puts it back', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window.locator('body').press('v');
    const picker: Locator = orbit.window.getByTestId('move-picker');
    // The search box is there a moment before it is connected, and would lose what is typed into it.
    await expect(picker.getByTestId('move-picker-folder')).not.toHaveCount(0);
    await picker.getByRole('textbox').fill('rec');
    await expect(picker.getByTestId('move-picker-folder')).toHaveCount(1);
    await picker.getByRole('textbox').press('Enter');
    await expect(picker).toHaveCount(0);
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(0);

    await orbit.window.locator('body').press('z');
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('files a message by dragging it onto a folder', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await expect(row(orbit, 'Invoice INV-2026-1042')).toHaveCount(1);
    // Playwright's dragTo waits on Electron forever, so the drag's events are sent from the page
    // itself, with a real DataTransfer, as a drag would send them.
    const isOver: boolean = await orbit.window.evaluate(
      ([subject, target]: readonly [string, string]): boolean => {
        const source: Element | undefined = [...document.querySelectorAll('[data-testid="message-row"]')].find(
          (candidate: Element): boolean => candidate.textContent.includes(subject),
        );
        const destination: Element | null = document.querySelector(`[data-folder="${target}"]`);
        const data: DataTransfer = new DataTransfer();
        const send: (element: Element | null | undefined, type: string) => void = (
          element: Element | null | undefined,
          type: string,
        ): void => {
          element?.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
        };
        send(source, 'dragstart');
        send(destination, 'dragover');
        const over: boolean = data.types.includes('application/x-orbit-mail');
        send(destination, 'drop');
        return over;
      },
      ['Invoice INV-2026-1042', 'Receipts'] as const,
    );
    expect(isOver).toBe(true);
    await expect(row(orbit, 'Invoice INV-2026-1042')).toHaveCount(0);
    await folder(orbit, 'Receipts').click();
    await expect(row(orbit, 'Invoice INV-2026-1042')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('moves a message to Junk with !, and back with Not junk', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Project kickoff on Monday').click();
    await orbit.window.locator('body').press('Shift+!');
    await expect(row(orbit, 'Project kickoff on Monday')).toHaveCount(0);

    await orbit.window.getByTestId('folder-junk').click();
    await row(orbit, 'Project kickoff on Monday').click({ modifiers: ['ControlOrMeta'] });
    await orbit.window.getByTestId('bulk-not-junk').click();
    await expect(row(orbit, 'Project kickoff on Monday')).toHaveCount(0);
    await orbit.window.getByTestId('folder-inbox').click();
    await expect(row(orbit, 'Project kickoff on Monday')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('marks a folder read, and empties Deleted after asking', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.getByTestId('folder-inbox').click();
    await orbit.window.getByTestId('mark-all-read').click();
    await expect(orbit.window.getByTestId('message-row').locator('[aria-label="Unread"]')).toHaveCount(0);

    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window.locator('body').press('Shift+#');
    await orbit.window.getByTestId('folder-trash').click();
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(1);
    await orbit.window.getByTestId('empty-folder').click();
    await orbit.window.getByTestId('confirm-cancel').click();
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(1);
    await orbit.window.getByTestId('empty-folder').click();
    await orbit.window.getByTestId('confirm-ok').click();
    await expect(orbit.window.getByTestId('message-row')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('shows only unread mail, oldest first, and lists the shortcuts with ?', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    const all: number = await orbit.window.getByTestId('message-row').count();
    await orbit.window.getByTestId('list-show').locator('select').selectOption('unread');
    const unread: number = await orbit.window.getByTestId('message-row').count();
    expect(unread).toBeLessThan(all);
    await expect(orbit.window.getByTestId('message-row').locator('[aria-label="Unread"]')).toHaveCount(unread);

    await orbit.window.getByTestId('list-show').locator('select').selectOption('all');
    const newest: string = (await orbit.window.getByTestId('message-row').first().textContent()) ?? '';
    await orbit.window.getByTestId('list-sort').locator('select').selectOption('oldest');
    await expect(orbit.window.getByTestId('message-row').last()).toHaveText(newest);

    await orbit.window.locator('body').press('Shift+?');
    await expect(orbit.window.getByTestId('shortcut-help')).toContainText('Move to a folder');
    await orbit.window.locator('body').press('Escape');
    await expect(orbit.window.getByTestId('shortcut-help')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

async function nameFolder(orbit: OrbitApp, name: string): Promise<void> {
  const dialog: Locator = orbit.window.getByTestId('folder-name-dialog');
  await dialog.getByRole('textbox').fill(name);
  await dialog.getByTestId('folder-name-save').click();
  await expect(dialog).toHaveCount(0);
}

test('makes a folder three levels deep, files into it, folds, renames and deletes', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.getByTestId('folder-inbox').click();
    await orbit.window.getByTestId('folder-new').click();
    await nameFolder(orbit, 'Projects');
    await folder(orbit, 'Projects').click();
    await orbit.window.getByTestId('folder-new').click();
    await nameFolder(orbit, 'Orbit');
    await folder(orbit, 'Projects / Orbit').click();
    await orbit.window.getByTestId('folder-new').click();
    await nameFolder(orbit, 'Releases');
    await expect(folder(orbit, 'Projects / Orbit / Releases')).toBeVisible();

    await orbit.window.getByTestId('folder-inbox').click();
    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window.locator('body').press('v');
    const picker: Locator = orbit.window.getByTestId('move-picker');
    await picker.getByRole('textbox').fill('releases');
    await picker.locator('[data-folder="Projects / Orbit / Releases"]').click();
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(0);
    await folder(orbit, 'Projects / Orbit / Releases').click();
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(1);

    await folder(orbit, 'Projects').getByTestId('folder-fold').click();
    await expect(folder(orbit, 'Projects / Orbit')).toHaveCount(0);
    await folder(orbit, 'Projects').getByTestId('folder-fold').click();
    await expect(folder(orbit, 'Projects / Orbit')).toBeVisible();

    await folder(orbit, 'Projects / Orbit').click();
    await orbit.window.getByTestId('folder-rename').click();
    await nameFolder(orbit, 'Orbit app');
    await expect(folder(orbit, 'Projects / Orbit app / Releases')).toBeVisible();

    await orbit.window.getByTestId('folder-move').click();
    await orbit.window.getByTestId('move-picker').locator('[data-folder="Top level"]').click();
    await expect(folder(orbit, 'Orbit app / Releases')).toBeVisible();

    await folder(orbit, 'Projects').click();
    await orbit.window.getByTestId('folder-delete').click();
    await orbit.window.getByTestId('confirm-ok').click();
    await expect(folder(orbit, 'Projects')).toHaveCount(0);
    await expect(folder(orbit, 'Orbit app')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});
