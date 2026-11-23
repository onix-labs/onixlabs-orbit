import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// Previewing, saving and opening attachments, against the pretend inbox.

async function openMail(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-mail').click();
  await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
}

function row(orbit: OrbitApp, text: string): Locator {
  return orbit.window.getByTestId('message-row').filter({ hasText: text });
}

function attachment(orbit: OrbitApp, name: string): Locator {
  return orbit.window.getByTestId('attachment').filter({ hasText: name });
}

test('previews a text attachment inside Orbit, and a PDF in a window of its own', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Q4 roadmap review').click();
    await orbit.window.getByTestId('conversation-message').first().click();
    await attachment(orbit, 'q4-roadmap.csv').getByTestId('attachment-preview').click();
    await expect(orbit.window.getByTestId('attachment-preview-text')).toContainText('Offline sync,Tom,At risk');
    await orbit.window.getByTestId('attachment-preview').getByRole('button', { name: 'Done' }).click();
    await expect(orbit.window.getByTestId('attachment-preview-text')).toHaveCount(0);

    await row(orbit, 'Invoice INV-2026-1042').click();
    await attachment(orbit, 'INV-2026-1042.pdf').getByTestId('attachment-preview').click();
    await expect
      .poll(async (): Promise<boolean> =>
        orbit.application.evaluate(({ BrowserWindow }): boolean =>
          BrowserWindow.getAllWindows().some((window: Electron.BrowserWindow): boolean =>
            window.webContents.getURL().endsWith('INV-2026-1042.pdf'),
          ),
        ),
      )
      .toBe(true);
  } finally {
    await orbit.dispose();
  }
});

test('saves an attachment to Downloads, and asks before opening a script dressed as a PDF', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Invoice INV-2026-1042').click();
    await attachment(orbit, 'INV-2026-1042.pdf').getByTestId('attachment-save').click();
    await expect(orbit.window.getByText('Saved INV-2026-1042.pdf to Downloads')).toBeVisible();
    expect(await readdir(join(orbit.dataFolder, 'Downloads'))).toContain('INV-2026-1042.pdf');

    await orbit.window.getByTestId('folder-junk').click();
    await row(orbit, 'CONGRATULATIONS').click();
    await attachment(orbit, 'claim-form.pdf').getByTestId('attachment-open').click();
    await expect(
      orbit.window.getByText('This kind of file can run programs or install software on your Mac.', { exact: false }),
    ).toBeVisible();
    await orbit.window.getByTestId('confirm-cancel').click();
    // Saved, marked as from the internet, and left unopened.
    expect(await readdir(join(orbit.dataFolder, 'Downloads'))).toContain('claim-form.pdf');
  } finally {
    await orbit.dispose();
  }
});
