import { expect, type FrameLocator, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

// Mail against the built-in pretend account, which every fresh data folder starts with.

async function openMail(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-mail').click();
  await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
}

function row(orbit: OrbitApp, text: string): Locator {
  return orbit.window.getByTestId('message-row').filter({ hasText: text });
}

function frame(orbit: OrbitApp): FrameLocator {
  return orbit.window.frameLocator('[data-testid="mail-frame"]');
}

test('shows the pretend inbox, with the unread count on Mail in the side strip', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await expect(orbit.window.getByTestId('mail-heading')).toHaveText('All inboxes');
    expect(await orbit.window.getByTestId('message-row').count()).toBeGreaterThan(5);
    await expect(orbit.window.getByTestId('mail-unread')).toHaveText(/^\d+$/);
  } finally {
    await orbit.dispose();
  }
});

test('shows HTML mail in a sandboxed frame with remote pictures held back', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Calm interfaces').click();
    const iframe: Locator = orbit.window.getByTestId('mail-frame');
    await expect(iframe).toHaveAttribute('sandbox', 'allow-same-origin');
    await expect(frame(orbit).locator('h1')).toHaveText('Issue 142: Calm interfaces');
    await expect(orbit.window.getByTestId('images-notice')).toBeVisible();
    await expect(frame(orbit).locator('img[src^="https:"]')).toHaveCount(0);
    await expect(frame(orbit).locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
      'content',
      /default-src 'none'; img-src data:;/,
    );

    await orbit.window.getByTestId('show-images').click();
    await expect(orbit.window.getByTestId('images-notice')).toHaveCount(0);
    await expect(frame(orbit).locator('img[src="https://images.weekindesign.example/header-142.png"]')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('strips the phishing message of its form and script, and shows where its link goes', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'your account has been limited').click();
    await expect(frame(orbit).getByText('Dear Customer,')).toBeVisible();
    await expect(frame(orbit).locator('form, input, script')).toHaveCount(0);
    await expect(frame(orbit).locator('a[href]')).toHaveCount(0);
    await expect(frame(orbit).locator('a[data-orbit-href]').first()).toHaveAttribute(
      'title',
      'http://paypa1-security.example/verify/login.php?id=88213',
    );
  } finally {
    await orbit.dispose();
  }
});

test('opens a link from a message in a new browser tab', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window
      .getByTestId('text-body')
      .getByRole('button', { name: /cedar-and-salt/ })
      .click();
    await expect(orbit.window).toHaveURL(/\/browser$/);
    await expect(orbit.window.locator('[data-testid^="tab-tab-"]')).toHaveCount(2);
  } finally {
    await orbit.dispose();
  }
});

test('moves through the list with J and K, and marks what it opens as read', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    const before: string = (await orbit.window.getByTestId('mail-unread').textContent()) ?? '';
    await orbit.window.locator('body').press('j');
    const first: string = (await orbit.window.getByTestId('reading-subject').textContent()) ?? '';
    await orbit.window.locator('body').press('j');
    await expect(orbit.window.getByTestId('reading-subject')).not.toHaveText(first);
    await orbit.window.locator('body').press('k');
    await expect(orbit.window.getByTestId('reading-subject')).toHaveText(first);
    await expect(orbit.window.getByTestId('mail-unread')).not.toHaveText(before);
  } finally {
    await orbit.dispose();
  }
});

test('writes a formatted message and sends it, arriving in Sent formatted', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.locator('body').press('c');
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('To', { exact: true }).fill('Ada Lovelace <ada@example.com>');
    await dialog.getByLabel('Subject').fill('Engines');
    const editor: Locator = dialog.getByLabel('Message', { exact: true });
    await editor.fill('How is the engine?');
    await editor.press('ControlOrMeta+a');
    await dialog.getByTestId('editor-bold').click();
    await dialog.getByTestId('compose-send').click();
    await expect(orbit.window.getByText('Message sent')).toBeVisible();
    await orbit.window.getByTestId('folder-sent').click();
    await row(orbit, 'Engines').click();
    await expect(frame(orbit).locator('strong')).toHaveText('How is the engine?');
  } finally {
    await orbit.dispose();
  }
});

test('sends a message with two attachments, which arrive with it in Sent', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.locator('body').press('c');
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await dialog.getByLabel('To', { exact: true }).fill('ada@example.com');
    await dialog.getByLabel('Subject').fill('Two files');
    await dialog.getByTestId('compose-file-input').setInputFiles([
      { name: 'plan.txt', mimeType: 'text/plain', buffer: Buffer.from('The plan') },
      { name: 'budget.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2\n') },
    ]);
    await expect(dialog.getByTestId('compose-file')).toHaveCount(2);
    await dialog.getByTestId('compose-send').click();
    await expect(orbit.window.getByText('Message sent')).toBeVisible();
    await orbit.window.getByTestId('folder-sent').click();
    await row(orbit, 'Two files').click();
    await expect(orbit.window.getByTestId('attachment')).toHaveCount(2);
    await expect(orbit.window.getByTestId('attachment').first()).toContainText('plan.txt');
  } finally {
    await orbit.dispose();
  }
});

test('suggests people the user has heard from as an address is typed', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.locator('body').press('c');
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    const to: Locator = dialog.getByLabel('To', { exact: true });
    await to.pressSequentially('sam');
    await expect(dialog.getByTestId('address-suggestion').first()).toContainText('sam.rivera@fastmail.example');
    await to.press('Enter');
    await expect(dialog.getByTestId('address-chip')).toHaveText(['Sam Rivera <sam.rivera@fastmail.example>']);
  } finally {
    await orbit.dispose();
  }
});

test('sends formatting, a picture in place and two attachments together', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.locator('body').press('c');
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await dialog.getByLabel('To', { exact: true }).fill('ada@example.com');
    await dialog.getByLabel('Subject').fill('Everything at once');
    const editor: Locator = dialog.getByLabel('Message', { exact: true });
    await editor.fill('The results');
    await editor.press('ControlOrMeta+a');
    await dialog.getByTestId('editor-bold').click();
    await editor.press('End');
    // A one-pixel PNG, pasted as a screenshot would be.
    await editor.evaluate((element: HTMLElement): void => {
      const pixel: string =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      const bytes: Uint8Array<ArrayBuffer> = Uint8Array.from(atob(pixel), (character: string): number =>
        character.charCodeAt(0),
      );
      const data: DataTransfer = new DataTransfer();
      data.items.add(new File([bytes], 'chart.png', { type: 'image/png' }));
      element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await expect(editor.locator('img')).toHaveCount(1);
    await dialog.getByTestId('compose-file-input').setInputFiles([
      { name: 'one.txt', mimeType: 'text/plain', buffer: Buffer.from('one') },
      { name: 'two.txt', mimeType: 'text/plain', buffer: Buffer.from('two') },
    ]);
    await expect(dialog.getByTestId('compose-file')).toHaveCount(2);
    await dialog.getByTestId('compose-send').click();
    await expect(orbit.window.getByText('Message sent')).toBeVisible();

    await orbit.window.getByTestId('folder-sent').click();
    await row(orbit, 'Everything at once').click();
    await expect(frame(orbit).locator('strong')).toHaveText('The results');
    await expect(orbit.window.getByTestId('attachment')).toHaveCount(2);
  } finally {
    await orbit.dispose();
  }
});

test('forwards a message with its attachment, which the user could remove', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Invoice').first().click();
    await orbit.window.getByTestId('forward').click();
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await expect(dialog.getByTestId('compose-forwarded-file')).toContainText('INV-2026-1042.pdf');
    await expect(dialog.getByTestId('mail-editor')).toContainText('Forwarded message');
    await dialog.getByLabel('To', { exact: true }).fill('books@example.com');
    await dialog.getByTestId('compose-send').click();
    await expect(orbit.window.getByText('Message sent')).toBeVisible();

    await orbit.window.getByTestId('folder-sent').click();
    await row(orbit, 'Fwd:').first().click();
    await expect(orbit.window.getByTestId('attachment')).toContainText('INV-2026-1042.pdf');
  } finally {
    await orbit.dispose();
  }
});

test('keeps a message being written through a quit, as one draft, and carries on with it', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await openMail(first);
  await first.window.locator('body').press('c');
  const dialog: Locator = first.window.getByTestId('compose-dialog');
  await dialog.getByLabel('Subject').fill('Written before a quit');
  await dialog.getByLabel('Message', { exact: true }).fill('Half of it');
  await expect(dialog.getByTestId('compose-draft-status')).toHaveText('Saved');
  await dialog.getByLabel('Message', { exact: true }).fill('Half of it, and more');
  await expect(dialog.getByTestId('compose-draft-status')).toHaveText('Saved');
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await openMail(second);
    await expect(second.window.getByTestId('unsent-notice')).toContainText('Written before a quit');
    await second.window.getByTestId('unsent-carry-on').click();
    const again: Locator = second.window.getByTestId('compose-dialog');
    await expect(again.getByTestId('mail-editor')).toContainText('Half of it, and more');
    await again.getByLabel('To', { exact: true }).fill('ada@example.com');
    await again.getByTestId('compose-send').click();
    await expect(second.window.getByText('Message sent')).toBeVisible();
    await second.window.getByTestId('folder-drafts').click();
    await expect(row(second, 'Written before a quit')).toHaveCount(0);
  } finally {
    await second.dispose();
  }
});

test('keeps the compose window open while other mail is read', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.locator('body').press('c');
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await dialog.getByLabel('Subject').fill('Still writing');
    await row(orbit, 'Dinner on Saturday?').click();
    await expect(orbit.window.getByTestId('reading-subject')).toHaveText('Dinner on Saturday?');
    await expect(dialog.getByLabel('Subject')).toHaveValue('Still writing');
  } finally {
    await orbit.dispose();
  }
});

test('keeps a message whose send failed, says why, and saves it as a draft', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.locator('body').press('c');
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    // The pretend inbox refuses .invalid addresses, as a real service refuses one it can't deliver to.
    await dialog.getByLabel('To', { exact: true }).fill('nobody@bounce.invalid');
    await dialog.getByLabel('Subject').fill('Undeliverable');
    await dialog.getByLabel('Message', { exact: true }).fill('This will not go.');
    await dialog.getByTestId('compose-send').click();
    await expect(dialog.getByTestId('compose-failure')).toContainText('would not send this message');
    await expect(dialog.getByLabel('Message', { exact: true })).toHaveText('This will not go.');

    await dialog.getByTestId('compose-failure-save-draft').click();
    await expect(dialog).toHaveCount(0);
    await orbit.window.getByTestId('folder-drafts').click();
    await expect(row(orbit, 'Undeliverable')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('asks before discarding a message with something written', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await orbit.window.locator('body').press('c');
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await dialog.getByLabel('Message', { exact: true }).fill('Half a thought');
    await dialog.getByTestId('compose-discard').click();
    await orbit.window.getByTestId('confirm-cancel').click();
    await expect(dialog.getByLabel('Message', { exact: true })).toHaveText('Half a thought');
    await dialog.getByTestId('compose-discard').click();
    await orbit.window.getByTestId('confirm-ok').click();
    await expect(dialog).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('replies with the original sender and subject filled in', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window.getByTestId('reply').click();
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await expect(dialog.getByTestId('address-chip')).toHaveText(['Sam Rivera <sam.rivera@fastmail.example>']);
    await expect(dialog.getByLabel('Subject')).toHaveValue('Re: Dinner on Saturday?');
    await expect(dialog.getByTestId('mail-editor')).toContainText('Sam Rivera');
    await expect(dialog.getByTestId('mail-editor').locator('blockquote')).toContainText('Saturday');
    await dialog.getByTestId('compose-discard').click();
    await expect(dialog).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('searches recent mail', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    const search: Locator = orbit.window.getByTestId('mail-search').getByRole('textbox');
    await search.fill('invoice');
    await search.press('Enter');
    await expect(orbit.window.getByTestId('mail-heading')).toHaveText('Results for “invoice”');
    await expect(orbit.window.getByTestId('message-row')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('archives a message with E', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Your order #PP-55102 has shipped').click();
    await orbit.window.locator('body').press('e');
    await expect(row(orbit, 'Your order #PP-55102 has shipped')).toHaveCount(0);
    await orbit.window.getByTestId('folder-archive').click();
    await expect(row(orbit, 'Your order #PP-55102 has shipped')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

// Adding Microsoft would now open the system browser on Microsoft's sign-in page, so the test stops
// at what Settings says: Orbit's own registration is used, and the steps for your own are still there.
test('lists accounts in Settings and says Microsoft needs no registration of your own', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await expect(orbit.window.getByTestId('account-pretend')).toContainText('you@orbit.example');
    await expect(orbit.window.getByTestId('built-in-microsoft')).toContainText('its own Microsoft registration');
    await expect(orbit.window.getByTestId('sign-in-setup')).toContainText('http://localhost');
  } finally {
    await orbit.dispose();
  }
});

test('sets a signature in Settings, which new messages end with', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('signature-pretend').click();
    const dialog: Locator = orbit.window.getByTestId('signature-dialog');
    await dialog.getByLabel('Signature', { exact: true }).fill('Ada Lovelace\nAnalytical Engines');
    await dialog.getByTestId('signature-save').click();
    await expect(orbit.window.getByText('Signature saved')).toBeVisible();
    await orbit.window.getByTestId('settings-close').click();

    await openMail(orbit);
    await orbit.window.locator('body').press('c');
    await expect(orbit.window.getByTestId('mail-editor')).toContainText('Analytical Engines');
  } finally {
    await orbit.dispose();
  }
});

test('adds an invitation to the calendar and accepts it, sending the reply', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Design sync').click();
    await expect(orbit.window.getByTestId('invitation')).toContainText('send your reply to the organiser');
    await orbit.window.getByTestId('add-to-calendar').click();
    await expect(orbit.window.getByText('Added Design sync to your calendar')).toBeVisible();
    await orbit.window.getByTestId('accept-invitation').click();
    await expect(orbit.window.getByText(/Accepted Design sync\. Your reply was sent to/)).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('makes a to-do and a note from a message', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window.getByTestId('create-todo').click();
    await expect(orbit.window.getByText('Added the to-do “Dinner on Saturday?”')).toBeVisible();
    await orbit.window.getByTestId('save-to-notes').click();
    await expect(orbit.window.getByText('Saved “Dinner on Saturday?” to notes')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});
