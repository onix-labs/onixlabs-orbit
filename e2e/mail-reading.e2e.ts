import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type FrameLocator, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

// Reading mail as it was meant to look, against the pretend inbox.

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

test('shows a picture the message carries in place, fetching nothing to do so', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Project kickoff on Monday').click();
    const picture: Locator = frame(orbit).getByAltText('Plan for the first sprint');
    await expect(picture).toHaveAttribute('src', /^data:image\/png;base64,/);
    await expect
      .poll(async (): Promise<number> => picture.evaluate((image: HTMLImageElement): number => image.naturalWidth))
      .toBe(16);
  } finally {
    await orbit.dispose();
  }
});

test('shows a five-message conversation whole, with the sent replies, oldest first', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Q4 roadmap review').click();
    const messages: Locator = orbit.window.getByTestId('conversation-message');
    await expect(messages).toHaveCount(5);
    await expect(messages.nth(0)).toContainText('Priya Natarajan');
    await expect(messages.nth(1)).toContainText('You');
    await expect(messages.nth(4)).toContainText('You');

    // The latest reply quotes Tom: the quote is folded until asked for.
    await messages.nth(4).click();
    await expect(orbit.window.getByTestId('text-body')).toContainText('Thanks Tom');
    await expect(orbit.window.getByTestId('text-body')).not.toContainText('Confirmed');
    await orbit.window.getByTestId('show-quoted').click();
    await expect(orbit.window.getByTestId('quoted-text')).toContainText('Confirmed');
  } finally {
    await orbit.dispose();
  }
});

test('shows plain mail in dark colours in dark mode, with the original a click away, and zooms', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByText('Dark', { exact: true }).click();
    await expect(orbit.window.locator('html')).toHaveAttribute('data-color-scheme', 'dark');
    await orbit.window.getByTestId('settings-close').click();
    await openMail(orbit);
    await row(orbit, 'Project kickoff on Monday').click();
    const background: () => Promise<string> = async (): Promise<string> =>
      frame(orbit)
        .locator('body')
        .evaluate((body: HTMLElement): string => getComputedStyle(body).backgroundColor);
    await expect.poll(background).toBe('rgb(29, 33, 37)');

    await orbit.window.getByTestId('original-colours').click();
    await expect.poll(background).toBe('rgb(255, 255, 255)');

    await orbit.window.getByTestId('zoom-in').click();
    await expect(orbit.window.getByTestId('zoom-level')).toHaveText('110%');

    // A designed newsletter keeps its own look.
    await row(orbit, 'Issue 142: Calm interfaces').click();
    await expect(orbit.window.getByTestId('reading-subject')).toHaveText('Issue 142: Calm interfaces');
    await expect(orbit.window.getByTestId('original-colours')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('shows a message’s source, and keeps it as a PDF in Downloads', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Project kickoff on Monday').click();
    await orbit.window.getByTestId('view-source').click();
    await expect(orbit.window.getByTestId('source-text')).toContainText('Subject: Project kickoff on Monday');
    await orbit.window.getByTestId('source-dialog').getByRole('button', { name: 'Done' }).click();
    await expect(orbit.window.getByTestId('source-dialog')).toHaveCount(0);

    await orbit.window.getByTestId('save-pdf').click();
    await expect(orbit.window.getByText('Saved Project kickoff on Monday.pdf to Downloads')).toBeVisible();
    expect(await readdir(join(orbit.dataFolder, 'Downloads'))).toContain('Project kickoff on Monday.pdf');
  } finally {
    await orbit.dispose();
  }
});

test('unsubscribes from a newsletter in one click, after asking', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Issue 142: Calm interfaces').click();
    await orbit.window.getByTestId('unsubscribe').click();
    await expect(
      orbit.window.getByText('Orbit will ask weekindesign.example to stop sending you this mail.'),
    ).toBeVisible();
    await orbit.window.getByTestId('confirm-ok').click();
    await expect(orbit.window.getByText('Unsubscribed. It can take a few days for the mail to stop.')).toBeVisible();

    await row(orbit, 'Dinner on Saturday?').click();
    await expect(orbit.window.getByTestId('unsubscribe')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});
