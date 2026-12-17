import { syntaxTree } from '@codemirror/language';
import {
  type EditorSelection,
  type EditorState,
  type Extension,
  Facet,
  type Range,
  StateField,
  type Transaction,
} from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView } from '@codemirror/view';
import { isAttachmentId } from '@shared/notes/is-attachment-id';

import type { NotePdfs } from '../pdfs/note-pdfs';
import type { FoundPdf } from './found-pdf';
import type { InlinePdfState } from './inline-pdf-state';
import { PdfWidget } from './pdf-widget';

// The syntax tree's own types, taken from CodeMirror rather than from @lezer/common, which Orbit
// does not depend on directly.
type SyntaxNode = ReturnType<ReturnType<typeof syntaxTree>['resolveInner']>;

/** A link's address to one of the note's own PDFs, just after the link's text. */
const pdfAddress: RegExp = /\]\(\s*<?attachment:([0-9a-f]{64}\.pdf)/g;

/** Where the editor's PDFs are read from; without it they stay links. */
const notePdfsFacet: Facet<NotePdfs, NotePdfs | undefined> = Facet.define<NotePdfs, NotePdfs | undefined>({
  combine: (values: ReadonlyArray<NotePdfs>): NotePdfs | undefined => values[0],
});

/**
 * Gives the editor somewhere to read its PDFs from, whether or not live preview is on.
 * @param pdfs The PDFs, or `undefined` to leave PDF links as links.
 * @returns Returns the extension.
 */
export function notePdfs(pdfs: NotePdfs | undefined): Extension {
  return pdfs === undefined ? [] : notePdfsFacet.of(pdfs);
}

/**
 * PDFs drawn in the live preview, as pictures are (see `inlinePictures`): a line holding only
 * links to the note's PDFs shows them in its place while the caret is elsewhere; any other line,
 * or the caret's, keeps its text and shows them below it. Each PDF loads only as it nears the
 * screen, and the editor sizes the rest from {@link PdfWidget.estimatedHeight}, so a note full of
 * PDFs types as quickly as one without.
 * @returns Returns the extension.
 */
export function inlinePdfs(): Extension {
  return inlinePdfField;
}

/**
 * Every link to one of the note's own PDFs, outside code, tables and pictures.
 * @param state The editor's state.
 * @returns Returns the links, in order.
 */
export function findPdfs(state: EditorState): ReadonlyArray<FoundPdf> {
  const text: string = state.doc.toString();
  if (!text.includes('attachment:')) {
    return [];
  }
  const found: Array<FoundPdf> = [];
  for (const match of text.matchAll(pdfAddress)) {
    const id: string | undefined = match[1];
    const link: SyntaxNode | undefined = linkAt(state, match.index);
    const opening: SyntaxNode | undefined = link?.getChildren('LinkMark')[0];
    const closing: SyntaxNode | undefined = link?.getChildren('LinkMark')[1];
    if (link === undefined || opening === undefined || closing === undefined || !isAttachmentId(id)) {
      continue;
    }
    if (found.at(-1)?.from !== link.from) {
      found.push({ from: link.from, to: link.to, id, name: text.slice(opening.to, closing.from).trim() });
    }
  }
  return found;
}

function linkAt(state: EditorState, at: number): SyntaxNode | undefined {
  let link: SyntaxNode | undefined = undefined;
  for (let node: SyntaxNode | null = syntaxTree(state).resolveInner(at, 1); node !== null; node = node.parent) {
    if (link === undefined && node.name === 'Image') {
      return undefined;
    }
    if (link === undefined && node.name === 'Link') {
      link = node;
    } else if (node.name === 'Table') {
      // A table is drawn whole by its own widget.
      return undefined;
    }
  }
  return link;
}

function touches(selection: EditorSelection, from: number, to: number): boolean {
  return selection.ranges.some(
    (range: { readonly from: number; readonly to: number }): boolean => range.from <= to && range.to >= from,
  );
}

function byLine(state: EditorState, found: ReadonlyArray<FoundPdf>): ReadonlyArray<ReadonlyArray<FoundPdf>> {
  const groups: Array<Array<FoundPdf>> = [];
  let lastLine: number = -1;
  for (const pdf of found) {
    const first: number = state.doc.lineAt(pdf.from).number;
    const current: Array<FoundPdf> | undefined = groups.at(-1);
    if (current !== undefined && first <= lastLine) {
      current.push(pdf);
    } else {
      groups.push([pdf]);
    }
    lastLine = Math.max(lastLine, state.doc.lineAt(pdf.to).number);
  }
  return groups;
}

function isOnlyPdfs(state: EditorState, from: number, to: number, pdfs: ReadonlyArray<FoundPdf>): boolean {
  let rest: string = '';
  let at: number = from;
  for (const pdf of pdfs) {
    rest += state.doc.sliceString(at, pdf.from);
    at = pdf.to;
  }
  rest += state.doc.sliceString(at, to);
  return rest.trim() === '';
}

function decorate(state: EditorState, found: ReadonlyArray<FoundPdf>): DecorationSet {
  const pdfs: NotePdfs | undefined = state.facet(notePdfsFacet);
  if (pdfs === undefined || found.length === 0) {
    return Decoration.none;
  }
  const ranges: Array<Range<Decoration>> = [];
  for (const group of byLine(state, found)) {
    const first: FoundPdf | undefined = group[0];
    const last: FoundPdf | undefined = group.at(-1);
    if (first === undefined || last === undefined) {
      continue;
    }
    const from: number = state.doc.lineAt(first.from).from;
    const to: number = state.doc.lineAt(last.to).to;
    const widget: PdfWidget = new PdfWidget(group, pdfs);
    if (!touches(state.selection, from, to) && isOnlyPdfs(state, from, to, group)) {
      ranges.push(Decoration.replace({ widget, block: true }).range(from, to));
    } else {
      ranges.push(Decoration.widget({ widget, block: true, side: 1 }).range(to));
    }
  }
  return Decoration.set(ranges, true);
}

function stateOf(state: EditorState): InlinePdfState {
  const found: ReadonlyArray<FoundPdf> = findPdfs(state);
  return { found, decorations: decorate(state, found) };
}

const inlinePdfField: StateField<InlinePdfState> = StateField.define<InlinePdfState>({
  create: (state: EditorState): InlinePdfState => stateOf(state),
  update: (value: InlinePdfState, transaction: Transaction): InlinePdfState => {
    if (transaction.docChanged || syntaxTree(transaction.startState) !== syntaxTree(transaction.state)) {
      return stateOf(transaction.state);
    }
    if (transaction.selection !== undefined && value.found.length > 0) {
      return { found: value.found, decorations: decorate(transaction.state, value.found) };
    }
    return value;
  },
  provide: (field: StateField<InlinePdfState>): Extension =>
    EditorView.decorations.from(field, (value: InlinePdfState): DecorationSet => value.decorations),
});
