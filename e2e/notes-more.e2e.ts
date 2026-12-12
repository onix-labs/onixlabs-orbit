import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// Notes beyond writing (#72): a note saved as a PDF, and templates.

test('saves a note as a PDF', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-notes-pdf-'));
  const file: string = join(folder, 'Standup.pdf');
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-note').click();
    await orbit.window.getByTestId('note-body').fill('# Standup\n\n- Ship the release\n- Rest');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
    await new OrbitUi(orbit).chooseInFileDialogs(file);
    await orbit.window.getByTestId('note-menu').click();
    await orbit.window.getByTestId('note-save-pdf').click();
    await expect(orbit.window.getByText('Saved the note as a PDF.')).toBeVisible();
    const pdf: Buffer = await readFile(file);
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});

test('starts a note from a template, and keeps a note as a template', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-from-template').click();
    await orbit.window.getByTestId('template-Meeting notes').click();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue(/^# Meeting: \w+/);
    await expect(orbit.window.getByTestId('note-preview').locator('h2')).toHaveText(['Agenda', 'Notes', 'Actions']);

    await orbit.window.getByTestId('note-body').fill('# Weekly review\n\n## Wins\n\n## Next week\n');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
    await orbit.window.getByTestId('note-menu').click();
    await orbit.window.getByTestId('save-as-template').click();
    await orbit.window.getByTestId('notebook-name').locator('input').fill('Review');
    await orbit.window.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(orbit.window.getByText('Saved “Review” as a template.')).toBeVisible();

    await orbit.window.getByTestId('new-from-template').click();
    await orbit.window.getByTestId('template-Review').click();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue('# Weekly review\n\n## Wins\n\n## Next week\n');
  } finally {
    await orbit.dispose();
  }
});
