import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// Setting up a meeting on Orbit's own calendar, against the pretend inbox: the people Mail knows
// are suggested, the invitation goes by email from the pretend account, and deleting the meeting
// asks before the cancellation goes.

async function openSent(orbit: OrbitApp): Promise<Locator> {
  await orbit.window.getByTestId('part-mail').click();
  await orbit.window.getByTestId('folder-sent').click();
  return orbit.window.getByTestId('message-row');
}

test('invites someone Mail knows from Orbit’s own calendar, and asks before cancelling', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    // Mail reads the pretend inbox first, so it knows who the user has heard from.
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window.getByTestId('message-row').filter({ hasText: 'Dinner on Saturday?' })).toBeVisible();

    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
    await orbit.window.getByTestId('new-event').click();
    const dialog: Locator = orbit.window.getByTestId('event-dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Title').fill('Supper club');

    await dialog.getByLabel('Invite people').fill('sam');
    const suggestion: Locator = dialog.getByTestId('attendee-suggestion').filter({ hasText: 'Sam Rivera' });
    await expect(suggestion).toBeVisible();
    await dialog.getByLabel('Invite people').press('Enter');
    const people: Locator = dialog.getByRole('list', { name: 'People' });
    await expect(people).toContainText('Sam Rivera <sam.rivera@fastmail.example>');
    await dialog.getByTestId('attendee-role').dispatchEvent('click');
    await expect(dialog.getByTestId('attendee-role')).toHaveText('Optional');

    // Orbit's own calendar sends the invitation through a mail account: the pretend one here.
    await expect(dialog.getByTestId('event-invite-from')).toContainText('you@orbit.example');
    await dialog.getByTestId('event-save').dispatchEvent('click');
    await expect(dialog).toBeHidden();

    await expect((await openSent(orbit)).filter({ hasText: 'Invitation: Supper club' })).toBeVisible({
      timeout: 15_000,
    });

    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
    await orbit.window.keyboard.press('a');
    await expect(orbit.window.getByTestId('agenda')).toContainText('Supper club');
    await orbit.window.getByTestId('agenda').getByText('Supper club').click();
    await expect(dialog).toBeVisible();
    await expect(people).toContainText('Optional');
    await dialog.getByTestId('event-delete').dispatchEvent('click');

    const question: Locator = orbit.window.getByTestId('notify-attendees');
    await expect(question).toContainText('Send a cancellation to attendees?');
    await expect(question).toContainText('1 person will be told “Supper club” is cancelled.');
    await orbit.window.getByTestId('notify-send').dispatchEvent('click');
    await expect(question).toBeHidden();
    await expect(orbit.window.getByTestId('agenda')).not.toContainText('Supper club');

    await expect((await openSent(orbit)).filter({ hasText: 'Cancelled: Supper club' })).toBeVisible({
      timeout: 15_000,
    });
  } finally {
    await orbit.dispose();
  }
});

test('cancelling the question keeps the meeting', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
    await orbit.window.getByTestId('new-event').click();
    const dialog: Locator = orbit.window.getByTestId('event-dialog');
    await dialog.getByLabel('Title').fill('Book group');
    await dialog.getByLabel('Invite people').fill('Lena Fischer <lena@contoso.example>');
    await dialog.getByTestId('event-save').dispatchEvent('click');
    await expect(dialog).toBeHidden();

    await orbit.window.keyboard.press('a');
    await orbit.window.getByTestId('agenda').getByText('Book group').click();
    await expect(dialog.getByRole('list', { name: 'People' })).toContainText('lena@contoso.example');
    await dialog.getByTestId('event-delete').dispatchEvent('click');
    await expect(orbit.window.getByTestId('notify-attendees')).toContainText('Send a cancellation');
    await orbit.window.getByTestId('notify-cancel').dispatchEvent('click');

    await expect(orbit.window.getByTestId('notify-attendees')).toBeHidden();
    await expect(orbit.window.getByTestId('agenda')).toContainText('Book group');
  } finally {
    await orbit.dispose();
  }
});
