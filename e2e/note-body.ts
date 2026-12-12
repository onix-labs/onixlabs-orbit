import { expect, type Locator, type Page } from '@playwright/test';

/**
 * The open note's editor: CodeMirror's editable element, which carries `data-testid="note-body"`.
 * Click it and type into it as a person would; use {@link fillNoteBody} and {@link expectNoteBody}
 * in place of `fill()` and `toHaveValue()`, which only work on text boxes.
 * @param window The Orbit window.
 * @returns Returns the editor.
 */
export function noteBody(window: Page): Locator {
  return window.getByTestId('note-body');
}

/**
 * Replaces the open note's text, as selecting everything and pasting it would.
 * @param window The Orbit window.
 * @param text The new Markdown.
 */
export async function fillNoteBody(window: Page, text: string): Promise<void> {
  const body: Locator = noteBody(window);
  await body.focus();
  await window.keyboard.press('ControlOrMeta+a');
  if (text === '') {
    await window.keyboard.press('Backspace');
    return;
  }
  await body.evaluate((element: Element, pasted: string): void => {
    const data: DataTransfer = new DataTransfer();
    data.setData('text/plain', pasted);
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
}

/**
 * The open note's Markdown, exactly as the editor holds it.
 * @param window The Orbit window.
 * @returns Returns the text.
 */
export async function noteBodyText(window: Page): Promise<string> {
  return noteBody(window).evaluate((element: Element): string => {
    // CodeMirror keeps its view on its elements (`cmTile`, from CodeMirror 6.39). The public way
    // in, `EditorView.findFromDOM`, needs CodeMirror's module, which a test page cannot import.
    const tile: unknown = Reflect.get(element, 'cmTile');
    const root: unknown = typeof tile === 'object' && tile !== null ? Reflect.get(tile, 'root') : undefined;
    const view: unknown = typeof root === 'object' && root !== null ? Reflect.get(root, 'view') : undefined;
    const state: unknown = typeof view === 'object' && view !== null ? Reflect.get(view, 'state') : undefined;
    const sliceDoc: unknown = typeof state === 'object' && state !== null ? Reflect.get(state, 'sliceDoc') : undefined;
    if (typeof sliceDoc !== 'function') {
      throw new Error('The note editor is not a CodeMirror view.');
    }
    const text: unknown = Reflect.apply(sliceDoc, state, []);
    return typeof text === 'string' ? text : '';
  });
}

/**
 * Waits for the open note's Markdown to be (or match) what is expected.
 * @param window The Orbit window.
 * @param expected The exact text, or a pattern.
 */
export async function expectNoteBody(window: Page, expected: string | RegExp): Promise<void> {
  const text: () => Promise<string> = async (): Promise<string> => noteBodyText(window);
  if (typeof expected === 'string') {
    await expect.poll(text).toBe(expected);
  } else {
    await expect.poll(text).toMatch(expected);
  }
}
