import { syntaxTree } from '@codemirror/language';
import {
  type EditorSelection,
  type EditorState,
  type Extension,
  type Range,
  StateEffect,
  type StateEffectType,
  StateField,
  type Transaction,
} from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView } from '@codemirror/view';
import type { AttachmentId } from '@shared/notes/attachment-id';

import type { FoundPicture } from './found-picture';
import type { InlinePictureState } from './inline-picture-state';
import type { NotePictures } from './note-pictures';
import { pictureFor } from './picture-for';
import { PictureWidget } from './picture-widget';
import type { ShownPicture } from './shown-picture';

// The syntax tree's own types, taken from CodeMirror rather than from @lezer/common, which Orbit
// does not depend on directly.
type SyntaxNode = ReturnType<ReturnType<typeof syntaxTree>['resolveInner']>;

/** No pictures known yet. */
export const noPictures: NotePictures = {
  urls: new Map<AttachmentId, string>(),
  missing: new Set<AttachmentId>(),
};

/** Tells the editor which of the note's pictures have arrived (or never will). */
export const setNotePictures: StateEffectType<NotePictures> = StateEffect.define<NotePictures>();

const hidden: Decoration = Decoration.replace({});

const notePicturesField: StateField<NotePictures> = StateField.define<NotePictures>({
  create: (): NotePictures => noPictures,
  update: (value: NotePictures, transaction: Transaction): NotePictures => {
    let pictures: NotePictures = value;
    for (const effect of transaction.effects) {
      if (effect.is(setNotePictures)) {
        pictures = effect.value;
      }
    }
    return pictures;
  },
});

/**
 * The note's pictures as far as they are known, kept in the editor's state whether or not live
 * preview is on, so turning it on draws them at once.
 * @param initial The pictures known when the note opens.
 * @returns Returns the extension.
 */
export function notePictures(initial: NotePictures): Extension {
  return notePicturesField.init((): NotePictures => initial);
}

/**
 * Pictures drawn in the live preview. A line holding only pictures shows them in its place while
 * the caret is elsewhere; any other line keeps its text with the pictures' Markdown hidden, and
 * shows them below it. On the caret's line the Markdown shows, and the pictures stay below it, so
 * one just pasted shows at once. Block widgets have to come from the state, not a view plugin; the
 * editor still only draws those in view, sizing the rest from {@link PictureWidget.estimatedHeight}.
 * @returns Returns the extension.
 */
export function inlinePictures(): Extension {
  return inlinePictureField;
}

/**
 * Every Markdown picture in the note, outside code and tables. Found by looking for `![` in the
 * text and asking the syntax tree about each, rather than walking the whole tree on every key.
 * @param state The editor's state.
 * @returns Returns the pictures, in order.
 */
export function findPictures(state: EditorState): ReadonlyArray<FoundPicture> {
  const text: string = state.doc.toString();
  const found: Array<FoundPicture> = [];
  let at: number = text.indexOf('![');
  while (at !== -1) {
    const image: SyntaxNode | undefined = imageAt(state, at);
    const picture: FoundPicture | undefined = image === undefined ? undefined : describe(image, text);
    if (picture !== undefined) {
      found.push(picture);
    }
    at = text.indexOf('![', Math.max(at + 2, image?.to ?? 0));
  }
  return found;
}

function imageAt(state: EditorState, at: number): SyntaxNode | undefined {
  let image: SyntaxNode | undefined = undefined;
  for (let node: SyntaxNode | null = syntaxTree(state).resolveInner(at, 1); node !== null; node = node.parent) {
    if (image === undefined && node.name === 'Image' && node.from === at) {
      image = node;
    } else if (image !== undefined && node.name === 'Table') {
      // A table is drawn whole by its own widget.
      return undefined;
    }
  }
  return image;
}

function describe(image: SyntaxNode, text: string): FoundPicture | undefined {
  const url: SyntaxNode | null = image.getChild('URL');
  const marks: ReadonlyArray<SyntaxNode> = image.getChildren('LinkMark');
  const opening: SyntaxNode | undefined = marks[0];
  const closing: SyntaxNode | undefined = marks[1];
  if (url === null || opening === undefined || closing === undefined) {
    return undefined;
  }
  return {
    from: image.from,
    to: image.to,
    source: text.slice(url.from, url.to).replace(/^<(.*)>$/, '$1'),
    alt: text.slice(opening.to, closing.from),
  };
}

function touches(selection: EditorSelection, from: number, to: number): boolean {
  return selection.ranges.some(
    (range: { readonly from: number; readonly to: number }): boolean => range.from <= to && range.to >= from,
  );
}

/**
 * The pictures grouped by the lines they sit on (a picture whose description wraps spans several).
 * @param state The editor's state.
 * @param found The pictures.
 * @returns Returns the groups, in order.
 */
function byLine(state: EditorState, found: ReadonlyArray<FoundPicture>): ReadonlyArray<ReadonlyArray<FoundPicture>> {
  const groups: Array<Array<FoundPicture>> = [];
  let lastLine: number = -1;
  for (const picture of found) {
    const first: number = state.doc.lineAt(picture.from).number;
    const current: Array<FoundPicture> | undefined = groups.at(-1);
    if (current !== undefined && first <= lastLine) {
      current.push(picture);
    } else {
      groups.push([picture]);
    }
    lastLine = Math.max(lastLine, state.doc.lineAt(picture.to).number);
  }
  return groups;
}

function decorate(state: EditorState, found: ReadonlyArray<FoundPicture>): DecorationSet {
  const pictures: NotePictures = state.field(notePicturesField, false) ?? noPictures;
  const ranges: Array<Range<Decoration>> = [];
  for (const group of byLine(state, found)) {
    const first: FoundPicture | undefined = group[0];
    const last: FoundPicture | undefined = group.at(-1);
    if (first === undefined || last === undefined) {
      continue;
    }
    const shownFound: Array<FoundPicture> = [];
    const shown: Array<ShownPicture> = [];
    for (const each of group) {
      const picture: ShownPicture | undefined = pictureFor(each.source, each.alt, pictures);
      if (picture !== undefined) {
        shownFound.push(each);
        shown.push(picture);
      }
    }
    if (shown.length === 0) {
      continue;
    }
    const from: number = state.doc.lineAt(first.from).from;
    const to: number = state.doc.lineAt(last.to).to;
    const widget: PictureWidget = new PictureWidget(shown);
    if (!touches(state.selection, from, to)) {
      if (isOnlyPictures(state, from, to, shownFound)) {
        ranges.push(Decoration.replace({ widget, block: true }).range(from, to));
        continue;
      }
      for (const picture of shownFound) {
        ranges.push(hidden.range(picture.from, picture.to));
      }
    }
    ranges.push(Decoration.widget({ widget, block: true, side: 1 }).range(to));
  }
  return Decoration.set(ranges, true);
}

function isOnlyPictures(state: EditorState, from: number, to: number, pictures: ReadonlyArray<FoundPicture>): boolean {
  let rest: string = '';
  let at: number = from;
  for (const picture of pictures) {
    rest += state.doc.sliceString(at, picture.from);
    at = picture.to;
  }
  rest += state.doc.sliceString(at, to);
  return rest.trim() === '';
}

function stateOf(state: EditorState): InlinePictureState {
  const found: ReadonlyArray<FoundPicture> = findPictures(state);
  return { found, decorations: decorate(state, found) };
}

const inlinePictureField: StateField<InlinePictureState> = StateField.define<InlinePictureState>({
  create: (state: EditorState): InlinePictureState => stateOf(state),
  update: (value: InlinePictureState, transaction: Transaction): InlinePictureState => {
    if (transaction.docChanged || syntaxTree(transaction.startState) !== syntaxTree(transaction.state)) {
      return stateOf(transaction.state);
    }
    const picturesChanged: boolean =
      transaction.startState.field(notePicturesField, false) !== transaction.state.field(notePicturesField, false);
    if (transaction.selection !== undefined || picturesChanged) {
      return { found: value.found, decorations: decorate(transaction.state, value.found) };
    }
    return value;
  },
  provide: (field: StateField<InlinePictureState>): Extension =>
    EditorView.decorations.from(field, (value: InlinePictureState): DecorationSet => value.decorations),
});
