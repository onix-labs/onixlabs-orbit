import { expect, type Locator, type Page } from '@playwright/test';

/** The editor's views, as the View control in the note's header names them. */
export type NoteView = 'write' | 'split' | 'preview';

/**
 * Shows the open note in a view, as choosing it in the View control would. Notes open in Write
 * view, where there is no rendered preview beside the editor.
 * @param window The Orbit window.
 * @param view The view.
 */
export async function chooseNoteView(window: Page, view: NoteView): Promise<void> {
  const option: Locator = window.getByTestId(`segment-${view}`);
  // The radio itself is hidden under its label, which takes the click.
  await option.check({ force: true });
  await expect(option).toBeChecked();
}

/**
 * The open note as rendered, beside the editor: switches to Split view first.
 * @param window The Orbit window.
 * @returns Returns the rendered note.
 */
export async function notePreview(window: Page): Promise<Locator> {
  await chooseNoteView(window, 'split');
  const preview: Locator = window.getByTestId('note-preview');
  await expect(preview).toBeVisible();
  return preview;
}
