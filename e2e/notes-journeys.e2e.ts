import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// Everyday notes: a notebook with a note in Markdown that is still there after a restart, and a
// folder of Markdown files brought in, links and all.

test('writes Markdown in a new notebook, kept across a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await first.window.getByTestId('part-notes').click();
  await first.window.getByTestId('new-notebook').click();
  await first.window.getByTestId('notebook-name').locator('input').fill('Work');
  await first.window.getByRole('button', { name: 'Create', exact: true }).click();
  await first.window.getByTestId('notebook-Work').click();

  await first.window.getByTestId('new-note').click();
  const body: Locator = first.window.getByTestId('note-body');
  await body.fill(
    '# Standup\n\nShip **the release** and *rest*.\n\n- Notes\n- Calendar\n\n[Orbit](https://orbit.example)',
  );
  await expect(first.window.getByTestId('save-state')).toHaveText('Saved');
  const preview: Locator = first.window.getByTestId('note-preview');
  await expect(preview.locator('h1')).toHaveText('Standup');
  await expect(preview.locator('strong')).toHaveText('the release');
  await expect(preview.locator('em')).toHaveText('rest');
  await expect(preview.locator('li')).toHaveCount(2);
  await expect(first.window.getByTestId('notebook-Work')).toContainText('1');
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await second.window.getByTestId('part-notes').click();
    await second.window.getByTestId('notebook-Work').click();
    await second.window.getByTestId('note-Standup').click();
    await expect(second.window.getByTestId('note-body')).toHaveValue(/Ship \*\*the release\*\*/);
    await expect(second.window.getByTestId('note-preview').locator('strong')).toHaveText('the release');
  } finally {
    await second.dispose();
  }
});

test('imports a folder of Markdown files, keeping their links', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-notes-'));
  await mkdir(join(folder, 'Recipes'));
  await writeFile(join(folder, 'Recipes', 'Pancakes.md'), '# Pancakes\n\nFlour, eggs, milk.\n');
  await writeFile(join(folder, 'Shopping.md'), '# Shopping\n\nEverything for [[Pancakes]].\n');
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await new OrbitUi(orbit).chooseInFileDialogs(folder);
    await orbit.window.getByTestId('notes-transfer').click();
    await orbit.window.getByRole('menuitem', { name: 'Import a folder of files…' }).click();
    await expect(orbit.window.getByText(/^Imported 2 notes into \d+ notebooks\./)).toBeVisible();
    await orbit.window.getByTestId('scope-all').click();
    await expect(orbit.window.getByTestId('note-Pancakes')).toBeVisible();
    await orbit.window.getByTestId('note-Shopping').click();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue(/Everything for \[\[Pancakes\]\]/);
    await orbit.window.getByTestId('note-preview').getByText('Pancakes').click();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue(/Flour, eggs, milk/);
    await expect(orbit.window.getByTestId('backlinks')).toContainText('Shopping');
    // Search finds the imported text.
    await orbit.window.getByTestId('note-search').locator('input').fill('flour');
    await expect(orbit.window.getByTestId('note-Pancakes')).toBeVisible();
    await expect(orbit.window.getByTestId('note-Shopping')).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});

test('renaming a note brings the links to it up to date, with an Undo', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-note').click();
    await orbit.window.getByTestId('note-body').fill('# Project plan\n\nShip it.');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
    await orbit.window.getByTestId('new-note').click();
    await orbit.window.getByTestId('note-body').fill('# Monday\n\nRead [[Project plan]] first.');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');

    await orbit.window.getByTestId('note-Project plan').click();
    await orbit.window.getByTestId('note-body').fill('# Roadmap\n\nShip it.');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
    // Leaving the note is when the links follow the new title.
    await orbit.window.getByTestId('note-Monday').click();
    await expect(orbit.window.getByText('Updated the links to “Roadmap” in 1 note.')).toBeVisible();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue('# Monday\n\nRead [[Roadmap]] first.');

    await orbit.window.getByRole('button', { name: 'Undo' }).click();
    await expect(orbit.window.getByTestId('note-body')).toHaveValue('# Monday\n\nRead [[Project plan]] first.');
    await expect(orbit.window.getByTestId('note-Project plan')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('scrolls through a library of 600 notes, loading as it goes', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-notes-many-'));
  for (let index: number = 0; index < 600; index++) {
    const name: string = `Note ${String(index).padStart(3, '0')}`;
    await writeFile(join(folder, `${name}.md`), `# ${name}\n\nText ${String(index)}.\n`);
  }
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await new OrbitUi(orbit).chooseInFileDialogs(folder);
    await orbit.window.getByTestId('notes-transfer').click();
    await orbit.window.getByRole('menuitem', { name: 'Import a folder of files…' }).click();
    await expect(orbit.window.getByText(/^Imported 600 notes/)).toBeVisible();
    await orbit.window.getByTestId('scope-all').click();
    await orbit.window.getByLabel('Sort notes by').selectOption('title');
    await expect(orbit.window.getByTestId('note-Note 000')).toBeVisible();
    // Only the rows on screen are drawn.
    expect(await orbit.window.locator('[data-testid^="note-Note "]').count()).toBeLessThan(100);
    const viewport: Locator = orbit.window.getByTestId('note-list-scroll');
    await expect
      .poll(
        async (): Promise<number> => {
          await viewport.evaluate((element: Element): void => {
            element.scrollTop = element.scrollHeight;
          });
          return orbit.window.getByTestId('note-Note 599').count();
        },
        { timeout: 20_000 },
      )
      .toBe(1);
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});
