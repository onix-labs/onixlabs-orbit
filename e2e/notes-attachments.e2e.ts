import { expect, type Locator, test } from '@playwright/test';

import { expectNoteBody, fillNoteBody, noteBody } from './note-body';
import { notePreview } from './note-view';
import { OrbitApp } from './orbit-app';

// A PDF dropped on a note: kept, shown as a chip with its size, and previewed in a window of its own.

test('keeps a PDF dropped on a note, shows it as a chip, and previews it', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-note').click();
    const body: Locator = noteBody(orbit.window);
    // Pasting leaves the caret at the end, where the file is then dropped.
    await fillNoteBody(orbit.window, '# Plans\n\n');
    await body.evaluate((area: Element): void => {
      const pdf: string =
        '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n' +
        '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n' +
        '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >> endobj\n' +
        'trailer << /Root 1 0 R >>\n%%EOF\n';
      const files: DataTransfer = new DataTransfer();
      files.items.add(new File([pdf], 'Plan.pdf', { type: 'application/pdf' }));
      area.dispatchEvent(new DragEvent('drop', { dataTransfer: files, bubbles: true, cancelable: true }));
    });

    await expectNoteBody(orbit.window, /^# Plans\n\n\[Plan\.pdf\]\(attachment:[0-9a-f]{64}\.pdf\)$/);
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
    const chip: Locator = (await notePreview(orbit.window)).locator('a.attachment-chip');
    await expect(chip).toContainText('Plan.pdf');
    await expect(chip).toContainText('bytes');
    await expect(orbit.window.getByTestId('attachment-usage')).toContainText('1 attached file');

    await chip.click();
    await expect
      .poll(async (): Promise<boolean> =>
        orbit.application.evaluate(({ BrowserWindow }): boolean =>
          BrowserWindow.getAllWindows().some((window: Electron.BrowserWindow): boolean =>
            window.webContents.getURL().endsWith('Plan.pdf'),
          ),
        ),
      )
      .toBe(true);
  } finally {
    await orbit.dispose();
  }
});
