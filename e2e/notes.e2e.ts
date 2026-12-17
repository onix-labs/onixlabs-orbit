import { expect, type Locator, test } from '@playwright/test';

import { expectNoteBody, fillNoteBody } from './note-body';
import { notePreview } from './note-view';
import { OrbitApp } from './orbit-app';

test('writes a note that is still there after a restart, and finds it by search', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await first.window.getByTestId('part-notes').click();
  await expect(first.window.getByTestId('notes-page')).toBeVisible();
  await expect(first.window.getByText('No notes here yet')).toBeVisible();

  await first.window.getByTestId('new-note').click();
  const body: Locator = first.window.getByTestId('note-body');
  await body.click();
  await body.pressSequentially('# Groceries\n- [ ] Milk\nEggs');
  await expect(first.window.getByTestId('save-state')).toHaveText('Saved');
  // Notes open in Write view; the rendered note shows beside the editor once Split is chosen.
  await expect(first.window.getByTestId('segment-write')).toBeChecked();
  await expect(first.window.getByTestId('note-preview')).toHaveCount(0);
  await expect((await notePreview(first.window)).locator('h1')).toHaveText('Groceries');
  await expect(first.window.getByTestId('note-Groceries')).toBeVisible();
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await second.window.getByTestId('part-notes').click();
    await expectNoteBody(second.window, '# Groceries\n- [ ] Milk\n- [ ] Eggs');
    // The view chosen is kept for next time.
    await expect(second.window.getByTestId('segment-split')).toBeChecked();
    await expect(second.window.getByTestId('note-preview').locator('h1')).toHaveText('Groceries');
    await second.window.getByTestId('note-search').locator('input').fill('eggs');
    await expect(second.window.getByTestId('note-Groceries')).toBeVisible();
    await second.window.getByTestId('note-search').locator('input').fill('nothing like this');
    await expect(second.window.getByText('Nothing matches')).toBeVisible();
  } finally {
    await second.dispose();
  }
});

test('links notes with [[ and moves a note to the trash and back', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-note').click();
    await fillNoteBody(orbit.window, '# Project plan\n\nShip it.');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');

    await orbit.window.getByTestId('new-note').click();
    const body: Locator = orbit.window.getByTestId('note-body');
    await body.click();
    await body.pressSequentially('# Monday\n\nRead [[proj');
    await expect(orbit.window.getByTestId('link-suggestions')).toContainText('Project plan');
    await body.press('Enter');
    await expectNoteBody(orbit.window, '# Monday\n\nRead [[Project plan]]');

    await (await notePreview(orbit.window)).getByText('Project plan').click();
    await expect(orbit.window.getByTestId('note-title')).toHaveAttribute('placeholder', 'Project plan');
    await expect(orbit.window.getByTestId('backlinks')).toContainText('Monday');

    await orbit.window.getByTestId('note-menu').click();
    await orbit.window.getByTestId('trash-note').click();
    await expect(orbit.window.getByText('In the trash')).toBeVisible();
    await orbit.window.getByTestId('restore-note').click();
    await expect(orbit.window.getByTestId('note-body')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});
