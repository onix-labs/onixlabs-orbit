import { expect, type Locator, test } from '@playwright/test';

import { MailTestServer } from './mail-test-server';
import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

// The mail journeys over real IMAP and SMTP servers, in the container only (Dovecot runs there).
test.skip(!MailTestServer.isAvailable(), 'Dovecot is not installed here.');

function message(subject: string, text: string, id: string): string {
  return [
    'From: "Grace Hopper" <grace@example.com>',
    'To: ada@orbit.test',
    `Subject: ${subject}`,
    `Message-ID: <${id}@example.com>`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    text,
    '',
  ].join('\r\n');
}

async function connect(orbit: OrbitApp, server: MailTestServer, password: string): Promise<Locator> {
  await chooseFromSidebarMenu(orbit.window, 'part-settings');
  await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
  await orbit.window.getByTestId('add-mail-server').click();
  const dialog: Locator = orbit.window.getByTestId('mail-server-dialog');
  await dialog.getByLabel('Email address').fill(server.email);
  await dialog.getByLabel('Password').fill(password);
  if ((await dialog.getByTestId('mail-server-settings').count()) === 0) {
    await dialog.getByTestId('mail-server-edit').click();
  }
  await dialog.getByLabel('Username').fill(server.email);
  await dialog.getByLabel('Incoming (IMAP) server').fill('127.0.0.1');
  await dialog.getByLabel('IMAP port').fill(String(server.imapPort));
  await dialog.getByTestId('imap-security').locator('select').selectOption('none');
  await dialog.getByLabel('Outgoing (SMTP) server').fill('127.0.0.1');
  await dialog.getByLabel('SMTP port').fill(String(server.smtpPort));
  await dialog.getByTestId('smtp-security').locator('select').selectOption('none');
  // Playwright's own clicks hang inside a dialog here; a dispatched click is what a press does.
  await dialog.getByTestId('mail-server-allow-unencrypted').getByRole('switch').dispatchEvent('click');
  await dialog.getByTestId('mail-server-connect').dispatchEvent('click');
  return dialog;
}

test('reads, answers, files and reports mail on a real mail server', async (): Promise<void> => {
  test.setTimeout(120_000);
  const server: MailTestServer = await MailTestServer.start();
  await server.deliver(message('Compiler notes', 'The first compiler is ready.', 'one'));
  await server.deliver(message('Prize waiting', 'Send your password to claim it.', 'two'));
  const orbit: OrbitApp = await OrbitApp.launch();
  const row = (text: string): Locator => orbit.window.getByTestId('message-row').filter({ hasText: text });
  try {
    const dialog: Locator = await connect(orbit, server, server.password);
    await expect(dialog).toHaveCount(0, { timeout: 15_000 });
    await expect(orbit.window.getByTestId('account-imap')).toHaveCount(1);
    await orbit.window.getByTestId('settings-close').click();
    await orbit.window.getByTestId('part-mail').click();

    // Reading.
    await row('Compiler notes').click();
    await expect(orbit.window.getByTestId('reading-from')).toContainText('grace@example.com');
    await expect(orbit.window.getByTestId('text-body')).toContainText('The first compiler is ready.');

    // Answering: it goes out through SMTP, joined to the message it answers, and is kept in Sent.
    await orbit.window.getByTestId('reply').click();
    const compose: Locator = orbit.window.getByTestId('compose-dialog');
    await compose.getByLabel('Message', { exact: true }).fill('Wonderful news — thank you.');
    await compose.getByTestId('compose-send').click();
    await expect(orbit.window.getByText('Message sent')).toBeVisible();
    await expect.poll((): number => server.sent.length).toBe(1);
    expect(server.sent[0]?.to).toEqual(['grace@example.com']);
    expect(server.sent[0]?.raw).toContain('In-Reply-To: <one@example.com>');
    await expect.poll(async (): Promise<number> => (await server.messagesIn('Sent')).length).toBe(1);

    // New mail shows by itself, without checking.
    await server.deliver(message('Just arrived', 'Hello again.', 'three'));
    await expect(row('Just arrived')).toBeVisible({ timeout: 15_000 });

    // Filing.
    await row('Just arrived').click();
    await orbit.window.getByTestId('archive').click();
    await expect.poll(async (): Promise<number> => (await server.messagesIn('Archive')).length).toBe(1);

    // Reporting: marked for the server's filter, and in Junk.
    await row('Prize waiting').click();
    await expect(orbit.window.getByTestId('text-body')).toContainText('Send your password to claim it.');
    await orbit.window.getByTestId('report-phishing').click();
    await orbit.window.getByTestId('confirm-ok').click();
    await expect.poll(async (): Promise<number> => (await server.messagesIn('Junk')).length).toBe(1);
    expect(await server.keywordsIn('Junk')).toContain('$Phishing');
    await expect.poll(async (): Promise<number> => (await server.messagesIn('INBOX')).length).toBe(1);
  } finally {
    await orbit.dispose();
    await server.stop();
  }
});

test('says so when the mail server refuses the password, and keeps no account', async (): Promise<void> => {
  const server: MailTestServer = await MailTestServer.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    const dialog: Locator = await connect(orbit, server, 'not-the-password');
    await expect(dialog.getByTestId('mail-server-failure')).toBeVisible({ timeout: 20_000 });
    await expect(orbit.window.getByTestId('account-imap')).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await server.stop();
  }
});
