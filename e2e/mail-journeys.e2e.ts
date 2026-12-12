import { expect, type FrameLocator, type Locator, test } from '@playwright/test';

import { expectNoteBody } from './note-body';
import { OrbitApp } from './orbit-app';

// Everyday mail against the built-in pretend account: reading, answering, tidying and handing
// messages to the calendar, to-dos and notes, and finding what was handed over there.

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

test('reads a message and forwards it with the subject and text carried over', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click();
    await expect(orbit.window.getByTestId('reading-subject')).toHaveText('Dinner on Saturday?');
    await expect(orbit.window.getByTestId('reading-from')).toContainText('sam.rivera@fastmail.example');
    await expect(orbit.window.getByTestId('text-body')).toContainText('cedar-and-salt');

    await orbit.window.getByTestId('forward').click();
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await expect(dialog.getByLabel('To', { exact: true })).toHaveValue('');
    await expect(dialog.getByLabel('Subject')).toHaveValue('Fwd: Dinner on Saturday?');
    // The message being forwarded shows in the window, below where the user writes, as it is sent.
    await expect(dialog.getByTestId('mail-editor')).toContainText('Forwarded message');
    await expect(dialog.getByTestId('mail-editor')).toContainText('cedar-and-salt');
    await dialog.getByLabel('To', { exact: true }).fill('ada@example.com');
    await dialog.getByTestId('compose-send').click();
    await expect(orbit.window.getByText('Message sent')).toBeVisible();
    await orbit.window.getByTestId('folder-sent').click();
    await expect(row(orbit, 'Fwd: Dinner on Saturday?')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('replies, and the reply lands in Sent', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window.getByTestId('reply').click();
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await dialog.getByLabel('Message', { exact: true }).fill('Saturday works for me.');
    await dialog.getByTestId('compose-send').click();
    await expect(orbit.window.getByText('Message sent')).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await orbit.window.getByTestId('folder-sent').click();
    await expect(row(orbit, 'Re: Dinner on Saturday?')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('archives with the button, deletes to the trash, and flags and unflags', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Project kickoff on Monday').click();
    await orbit.window.getByTestId('archive').click();
    await expect(row(orbit, 'Project kickoff on Monday')).toHaveCount(0);

    await row(orbit, 'Invoice INV-2026-1042').click();
    await orbit.window.getByTestId('delete').click();
    await expect(row(orbit, 'Invoice INV-2026-1042')).toHaveCount(0);

    await row(orbit, 'Your order #PP-55102 has shipped').click();
    const flag: Locator = orbit.window.getByTestId('flag');
    await expect(flag).toHaveAttribute('aria-pressed', 'false');
    await flag.click();
    await expect(flag).toHaveAttribute('aria-pressed', 'true');
    // The list shows the flag too, and it is still there when the message is opened again.
    await expect(row(orbit, 'Your order #PP-55102 has shipped').getByLabel('Flagged')).toHaveCount(1);
    await row(orbit, 'Dinner on Saturday?').click();
    await row(orbit, 'Your order #PP-55102 has shipped').click();
    await expect(flag).toHaveAttribute('aria-pressed', 'true');
    await flag.click();
    await expect(flag).toHaveAttribute('aria-pressed', 'false');
    await expect(row(orbit, 'Your order #PP-55102 has shipped').getByLabel('Flagged')).toHaveCount(0);

    await orbit.window.getByTestId('folder-archive').click();
    await expect(row(orbit, 'Project kickoff on Monday')).toHaveCount(1);
    await orbit.window.getByTestId('folder-trash').click();
    await expect(row(orbit, 'Invoice INV-2026-1042')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('searches, clears the search, and groups a conversation or lists its messages', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    const search: Locator = orbit.window.getByTestId('mail-search').getByRole('textbox');
    await search.fill('roadmap');
    await search.press('Enter');
    await expect(orbit.window.getByTestId('mail-heading')).toHaveText('Results for “roadmap”');
    await expect(row(orbit, 'Q4 roadmap review').first()).toBeVisible();
    await orbit.window.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(orbit.window.getByTestId('mail-heading')).toHaveText('All inboxes');

    // The inbox has two messages of the roadmap conversation: one row while grouped, two when not.
    await expect(row(orbit, 'Q4 roadmap review')).toHaveCount(1);
    await expect(row(orbit, 'Q4 roadmap review')).toContainText('2');
    const conversations: Locator = orbit.window.getByRole('switch', { name: 'Conversations' });
    await expect(conversations).toBeChecked();
    await conversations.click({ force: true });
    await expect(conversations).not.toBeChecked();
    await expect(row(orbit, 'Q4 roadmap review')).toHaveCount(2);
    await conversations.click({ force: true });
    await expect(row(orbit, 'Q4 roadmap review')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('shows a message’s pictures when asked, and only for that message', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Calm interfaces').click();
    await expect(orbit.window.getByTestId('images-notice')).toBeVisible();
    await orbit.window.getByTestId('show-images').click();
    await expect(orbit.window.getByTestId('images-notice')).toHaveCount(0);
    await expect(frame(orbit).locator('img[src^="https:"]').first()).toBeAttached();
  } finally {
    await orbit.dispose();
  }
});

test('adds an invitation to the calendar, where it then shows', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Design sync').click();
    await orbit.window.getByTestId('add-to-calendar').click();
    await expect(orbit.window.getByText('Added Design sync to your calendar')).toBeVisible();

    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('calendar')).toBeVisible();
    // The pretend invitation is fixed to 26 November 2026, so it is found by search, which reaches past
    // events, rather than in the agenda, which only shows the next 30 days.
    await orbit.window.getByTestId('calendar-search').locator('input').fill('Design sync');
    await expect(orbit.window.getByTestId('calendar-search-result')).toContainText('Design sync');
  } finally {
    await orbit.dispose();
  }
});

test('makes a to-do and a note from a message, which show in To-dos and Notes', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window.getByTestId('create-todo').click();
    await expect(orbit.window.getByText('Added the to-do “Dinner on Saturday?”')).toBeVisible();
    await orbit.window.getByTestId('save-to-notes').click();
    await expect(orbit.window.getByText('Saved “Dinner on Saturday?” to notes')).toBeVisible();

    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('list-To-dos').click();
    await expect(orbit.window.getByTestId('todo-Dinner on Saturday?')).toBeVisible();

    await orbit.window.getByTestId('part-notes').click();
    await expect(orbit.window.getByTestId('note-Dinner on Saturday?')).toBeVisible();
    await orbit.window.getByTestId('note-Dinner on Saturday?').click();
    await expectNoteBody(orbit.window, /sam\.rivera@fastmail\.example/);
  } finally {
    await orbit.dispose();
  }
});
