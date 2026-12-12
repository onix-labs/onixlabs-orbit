import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// Notes beyond writing (#72): a note saved as a PDF, templates, the daily note, and an Evernote
// export brought in.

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

test('opens today’s note from the menu, made once from the daily log', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await new OrbitUi(orbit).chooseMenuItem('File', 'Today’s Note');
    await expect(orbit.window.getByTestId('note-body')).toHaveValue(/^# \w+.* \d{4}\n\n## Plan/);
    await orbit.window.getByTestId('note-body').fill('# Today\n\nWrote the release notes');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');

    await orbit.window.getByTestId('new-note').click();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue('');
    await orbit.window.getByTestId('todays-note').click();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue('# Today\n\nWrote the release notes');
  } finally {
    await orbit.dispose();
  }
});

test('imports an Evernote export as a notebook', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-notes-enex-'));
  const file: string = join(folder, 'Recipes.enex');
  await writeFile(
    file,
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE en-export SYSTEM "http://xml.evernote.com/pub/evernote-export4.dtd">
<en-export><note><title>Pancakes</title><created>20250301T081500Z</created><tag>breakfast</tag>
<content><![CDATA[<?xml version="1.0" encoding="UTF-8"?><en-note><div>Flour, eggs, milk.</div>
<div><en-todo checked="true"/>Buy eggs</div></en-note>]]></content></note></en-export>`,
  );
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await new OrbitUi(orbit).chooseInFileDialogs(file);
    await orbit.window.getByTestId('notes-transfer').click();
    await orbit.window.getByRole('menuitem', { name: 'Import from Evernote…' }).click();
    await expect(orbit.window.getByText('Imported 1 notes into 1 notebooks.')).toBeVisible();
    await orbit.window.getByTestId('notebook-Recipes').click();
    await orbit.window.getByTestId('note-Pancakes').click();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue('Flour, eggs, milk.\n\n- [x] Buy eggs\n');
    await expect(orbit.window.getByTestId('tag-breakfast')).toBeVisible();
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});
