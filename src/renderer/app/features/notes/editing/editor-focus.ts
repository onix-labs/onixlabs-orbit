import {
  type EditorSelection,
  type EditorState,
  type Extension,
  StateEffect,
  type StateEffectType,
  StateField,
  type Transaction,
} from '@codemirror/state';
import { EditorView } from '@codemirror/view';

/** Tells the editor's state that the editor has gained or lost focus. */
export const setEditorFocus: StateEffectType<boolean> = StateEffect.define<boolean>();

const editorFocusField: StateField<boolean> = StateField.define<boolean>({
  create: (): boolean => false,
  update: (value: boolean, transaction: Transaction): boolean => {
    let isFocused: boolean = value;
    for (const effect of transaction.effects) {
      if (effect.is(setEditorFocus)) {
        isFocused = effect.value;
      }
    }
    return isFocused;
  },
  provide: (): Extension =>
    EditorView.focusChangeEffect.of((_state: EditorState, focusing: boolean): StateEffect<boolean> =>
      setEditorFocus.of(focusing),
    ),
});

/**
 * Whether the editor has focus, kept in its state so the block widgets (tables, pictures, PDFs),
 * which come from the state, follow the same rule as the rest of the live preview: away from the
 * editor, every line shows formatted, wherever the caret was left.
 * @param isFocused Whether the editor has focus as the state is made (a note opened while typing).
 * @returns Returns the extension.
 */
export function editorFocus(isFocused: boolean): Extension {
  return editorFocusField.init((): boolean => isFocused);
}

/**
 * Whether the focus changed in a transaction, so the block widgets are drawn again.
 * @param transaction The transaction.
 * @returns Returns `true` when it did.
 */
export function focusChanged(transaction: Transaction): boolean {
  return transaction.effects.some((effect: StateEffect<unknown>): boolean => effect.is(setEditorFocus));
}

/**
 * Whether a range shows its Markdown: the editor has focus and a selection touches the range.
 * Without focus tracking in the state (an editor made outside {@link MarkdownSurface}), the
 * selection alone decides.
 * @param state The editor's state.
 * @param from Where the range starts.
 * @param to Where it ends.
 * @returns Returns `true` when the range shows its Markdown.
 */
export function isRevealed(state: EditorState, from: number, to: number): boolean {
  return (state.field(editorFocusField, false) ?? true) && touches(state.selection, from, to);
}

function touches(selection: EditorSelection, from: number, to: number): boolean {
  return selection.ranges.some(
    (range: { readonly from: number; readonly to: number }): boolean => range.from <= to && range.to >= from,
  );
}
