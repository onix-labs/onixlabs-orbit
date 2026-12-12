import type { ComponentFixture } from '@angular/core/testing';
import { EditorSelection, Transaction } from '@codemirror/state';
import { EditorView } from '@codemirror/view';

import { queryByTestId } from './query-by-test-id';

/**
 * Finds the CodeMirror editor inside an element with a `data-testid`.
 * @param fixture The fixture.
 * @param testId The test id of the editor's host.
 * @returns Returns the editor, or `undefined` when there is none.
 */
export function queryEditorByTestId<TComponent>(
  fixture: ComponentFixture<TComponent>,
  testId: string,
): EditorView | undefined {
  const host: HTMLElement | undefined = queryByTestId(fixture, testId);
  return host === undefined ? undefined : (EditorView.findFromDOM(host) ?? undefined);
}

/**
 * Replaces an editor's text, and puts the caret somewhere. Undo does not take it back, so a test
 * can undo what it does next on its own.
 * @param view The editor.
 * @param text The new text.
 * @param anchor Where the selection starts (the end of the text if not given).
 * @param head Where the selection ends (the anchor if not given).
 */
export function typeInto(view: EditorView, text: string, anchor: number = text.length, head: number = anchor): void {
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: text },
    selection: EditorSelection.single(anchor, head),
    userEvent: 'input.type',
    annotations: Transaction.addToHistory.of(false),
  });
}
