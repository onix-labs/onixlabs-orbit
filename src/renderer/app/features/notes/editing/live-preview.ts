import { syntaxTree } from '@codemirror/language';
import {
  type EditorSelection,
  type EditorState,
  type Extension,
  type Range,
  StateField,
  type Transaction,
} from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  type PluginValue,
  ViewPlugin,
  type ViewUpdate,
} from '@codemirror/view';

import { inlinePdfs } from './inline-pdfs';
import { inlinePictures } from './inline-pictures';
import { BulletWidget, CheckboxWidget, RuleWidget, TableWidget } from './preview-widgets';

// The syntax tree's own types, taken from CodeMirror rather than from @lezer/common, which Orbit
// does not depend on directly.
type SyntaxTree = ReturnType<typeof syntaxTree>;
type SyntaxNode = ReturnType<SyntaxTree['resolveInner']>;
type SyntaxNodeRef = Parameters<NonNullable<Parameters<SyntaxTree['iterate']>[0]['enter']>>[0];

/** A `[[link]]` or `[[link|label]]`. */
export const wikiLinkPattern: RegExp = /\[\[([^[\]\n|]+)(?:\|([^[\]\n]+))?\]\]/g;

const hidden: Decoration = Decoration.replace({});
const bullet: Decoration = Decoration.replace({ widget: new BulletWidget() });
const rule: Decoration = Decoration.replace({ widget: new RuleWidget() });
const marks: ReadonlyMap<string, Decoration> = new Map<string, Decoration>([
  ['Emphasis', Decoration.mark({ class: 'cm-lp-em' })],
  ['StrongEmphasis', Decoration.mark({ class: 'cm-lp-strong' })],
  ['Strikethrough', Decoration.mark({ class: 'cm-lp-strike' })],
  ['InlineCode', Decoration.mark({ class: 'cm-lp-code' })],
  ['Link', Decoration.mark({ class: 'cm-lp-link' })],
  ['Autolink', Decoration.mark({ class: 'cm-lp-link' })],
  ['Image', Decoration.mark({ class: 'cm-lp-image' })],
  ['HTMLTag', Decoration.mark({ class: 'cm-lp-html' })],
  ['HTMLBlock', Decoration.mark({ class: 'cm-lp-html' })],
]);
const wikiLink: Decoration = Decoration.mark({ class: 'cm-lp-wikilink' });
const quoteLine: Decoration = Decoration.line({ class: 'cm-lp-quote' });
const codeLine: Decoration = Decoration.line({ class: 'cm-lp-codeblock' });
const fence: Decoration = Decoration.mark({ class: 'cm-lp-fence' });
const tableLine: Decoration = Decoration.line({ class: 'cm-lp-table-source' });
const headingLines: ReadonlyArray<Decoration> = [1, 2, 3, 4, 5, 6].map((level: number): Decoration =>
  Decoration.line({ class: `cm-lp-heading cm-lp-h${String(level)}` }),
);
/** Blocks a table may sit in; the table search goes no deeper. */
const tableParents: ReadonlySet<string> = new Set<string>([
  'Document',
  'Blockquote',
  'BulletList',
  'OrderedList',
  'ListItem',
]);

/**
 * Live preview: the note's Markdown stays exactly as typed, but on every line except the caret's
 * its symbols hide and it shows formatted: headings sized, emphasis styled, links as their text,
 * checklist boxes as boxes, bullets as dots, rules as lines, tables as tables, `[[links]]` as
 * links, the note's own pictures as pictures and its PDFs as their pages. Nothing here changes the text; it only decorates it.
 * @returns Returns the extension.
 */
export function livePreview(): Extension {
  return [previewPlugin, tableField, inlinePictures(), inlinePdfs()];
}

/**
 * The `[[link]]` at a position, if there is one.
 * @param state The editor's state.
 * @param at The position.
 * @returns Returns the linked note's title, or `undefined`.
 */
export function wikiLinkAt(state: EditorState, at: number): string | undefined {
  const line: { readonly from: number; readonly text: string } = state.doc.lineAt(at);
  for (const match of line.text.matchAll(wikiLinkPattern)) {
    const from: number = line.from + match.index;
    if (at >= from && at <= from + match[0].length) {
      return match[1]?.trim();
    }
  }
  return undefined;
}

class PreviewPlugin implements PluginValue {
  public decorations: DecorationSet;

  public constructor(view: EditorView) {
    this.decorations = decorate(view);
  }

  public update(update: ViewUpdate): void {
    if (
      update.docChanged ||
      update.viewportChanged ||
      update.selectionSet ||
      update.focusChanged ||
      syntaxTree(update.startState) !== syntaxTree(update.state)
    ) {
      this.decorations = decorate(update.view);
    }
  }
}

const previewPlugin: Extension = ViewPlugin.fromClass(PreviewPlugin, {
  decorations: (plugin: PreviewPlugin): DecorationSet => plugin.decorations,
});

/** Lines holding a selection, shown as plain Markdown. None while the editor is not focused. */
function activeLines(view: EditorView): ReadonlySet<number> {
  const lines: Set<number> = new Set<number>();
  if (!view.hasFocus) {
    return lines;
  }
  for (const range of view.state.selection.ranges) {
    const first: number = view.state.doc.lineAt(range.from).number;
    const last: number = view.state.doc.lineAt(range.to).number;
    for (let line: number = first; line <= last; line++) {
      lines.add(line);
    }
  }
  return lines;
}

function decorate(view: EditorView): DecorationSet {
  const state: EditorState = view.state;
  const active: ReadonlySet<number> = activeLines(view);
  const ranges: Array<Range<Decoration>> = [];
  const isActive: (from: number, to?: number) => boolean = (from: number, to: number = from): boolean => {
    const first: number = state.doc.lineAt(from).number;
    const last: number = state.doc.lineAt(to).number;
    for (let line: number = first; line <= last; line++) {
      if (active.has(line)) {
        return true;
      }
    }
    return false;
  };
  const hide: (from: number, to: number) => void = (from: number, to: number): void => {
    if (to > from) {
      ranges.push(hidden.range(from, to));
    }
  };
  const lines: (from: number, to: number, decoration: Decoration) => void = (
    from: number,
    to: number,
    decoration: Decoration,
  ): void => {
    for (let at: number = state.doc.lineAt(from).from; at <= to;) {
      const line: { readonly from: number; readonly to: number } = state.doc.lineAt(at);
      ranges.push(decoration.range(line.from));
      at = line.to + 1;
    }
  };
  const spaceAfter: (at: number) => number = (at: number): number => (state.sliceDoc(at, at + 1) === ' ' ? 1 : 0);
  const wikiRanges: Array<readonly [number, number]> = [];

  for (const { from, to } of view.visibleRanges) {
    for (let at: number = from; at <= to;) {
      const line: { readonly from: number; readonly to: number; readonly text: string } = state.doc.lineAt(at);
      for (const match of line.text.matchAll(wikiLinkPattern)) {
        const start: number = line.from + match.index;
        const end: number = start + match[0].length;
        if (isInCode(state, start)) {
          continue;
        }
        wikiRanges.push([start, end]);
        ranges.push(wikiLink.range(start, end));
        if (!active.has(state.doc.lineAt(start).number)) {
          const alias: string | undefined = match[2];
          hide(start, alias === undefined ? start + 2 : end - 2 - alias.length);
          hide(end - 2, end);
        }
      }
      at = line.to + 1;
    }

    syntaxTree(state).iterate({
      from,
      to,
      enter: (node: SyntaxNodeRef): boolean | undefined => {
        const name: string = node.name;
        const heading: RegExpExecArray | null = /^(?:ATX|Setext)Heading(\d)$/.exec(name);
        if (heading !== null) {
          lines(node.from, node.to, headingLines[Number(heading[1]) - 1] ?? hidden);
          return undefined;
        }
        // `[[Title]]` reads to Markdown as brackets around a link; it is a wiki link instead.
        if (
          name === 'Link' &&
          wikiRanges.some(([start, end]: readonly [number, number]): boolean => node.from < end && node.to > start)
        ) {
          return false;
        }
        const mark: Decoration | undefined = marks.get(name);
        if (mark !== undefined && node.to > node.from) {
          ranges.push(mark.range(node.from, node.to));
        }
        switch (name) {
          case 'HeaderMark':
            if (node.node.parent?.name.startsWith('ATX') === true && !isActive(node.from)) {
              hide(node.from, node.to + spaceAfter(node.to));
            }
            return undefined;
          case 'EmphasisMark':
          case 'StrikethroughMark':
            if (!isActive(node.from)) {
              hide(node.from, node.to);
            }
            return undefined;
          case 'CodeMark':
            if (node.node.parent?.name === 'InlineCode' && !isActive(node.from)) {
              hide(node.from, node.to);
            }
            return undefined;
          case 'Link':
            hideLinkSyntax(node.node, isActive(node.from, node.to), hide);
            return undefined;
          case 'Blockquote':
            lines(node.from, node.to, quoteLine);
            return undefined;
          case 'QuoteMark':
            if (!isActive(node.from)) {
              hide(node.from, node.to + spaceAfter(node.to));
            }
            return undefined;
          case 'ListMark':
            listMark(node.node, isActive(node.from), hide, ranges);
            return undefined;
          case 'TaskMarker':
            if (!isActive(node.from)) {
              const checked: boolean = /x/i.test(state.sliceDoc(node.from, node.to));
              ranges.push(Decoration.replace({ widget: new CheckboxWidget(checked) }).range(node.from, node.to));
            }
            return undefined;
          case 'HorizontalRule':
            if (!isActive(node.from)) {
              ranges.push(rule.range(node.from, node.to));
            }
            return undefined;
          case 'FencedCode':
          case 'CodeBlock':
            lines(node.from, node.to, codeLine);
            for (const child of [...node.node.getChildren('CodeMark'), ...node.node.getChildren('CodeInfo')]) {
              ranges.push(fence.range(child.from, child.to));
            }
            return false;
          case 'Table':
            if (isActive(node.from, node.to)) {
              lines(node.from, node.to, tableLine);
            }
            return false;
          default:
            return undefined;
        }
      },
    });
  }
  return Decoration.set(ranges, true);
}

function hideLinkSyntax(link: SyntaxNode, isActive: boolean, hide: (from: number, to: number) => void): void {
  const linkMarks: ReadonlyArray<SyntaxNode> = link.getChildren('LinkMark');
  const opening: SyntaxNode | undefined = linkMarks[0];
  const closing: SyntaxNode | undefined = linkMarks[1];
  if (isActive || link.getChild('URL') === null || opening === undefined || closing === undefined) {
    return;
  }
  hide(opening.from, opening.to);
  hide(closing.from, link.to);
}

function listMark(
  mark: SyntaxNode,
  isActive: boolean,
  hide: (from: number, to: number) => void,
  ranges: Array<Range<Decoration>>,
): void {
  const item: SyntaxNode | null = mark.parent;
  if (isActive || item?.parent?.name !== 'BulletList') {
    return;
  }
  const task: SyntaxNode | null = item.getChild('Task');
  if (task !== null) {
    hide(mark.from, task.from);
  } else {
    ranges.push(bullet.range(mark.from, mark.to));
  }
}

function isInCode(state: EditorState, at: number): boolean {
  for (let node: SyntaxNode | null = syntaxTree(state).resolveInner(at, 1); node !== null; node = node.parent) {
    if (['InlineCode', 'FencedCode', 'CodeBlock', 'CodeText'].includes(node.name)) {
      return true;
    }
  }
  return false;
}

function touches(selection: EditorSelection, from: number, to: number): boolean {
  return selection.ranges.some(
    (range: { readonly from: number; readonly to: number }): boolean => range.from <= to && range.to >= from,
  );
}

/** Tables away from the caret, drawn as tables. Block widgets must come from the state, not a view plugin. */
function tables(state: EditorState): DecorationSet {
  const ranges: Array<Range<Decoration>> = [];
  syntaxTree(state).iterate({
    enter: (node: SyntaxNodeRef): boolean => {
      if (node.name === 'Table') {
        const from: number = state.doc.lineAt(node.from).from;
        const to: number = state.doc.lineAt(node.to).to;
        if (!touches(state.selection, from, to)) {
          const widget: TableWidget = new TableWidget(state.doc.sliceString(from, to));
          ranges.push(Decoration.replace({ widget, block: true }).range(from, to));
        }
        return false;
      }
      return tableParents.has(node.name);
    },
  });
  return Decoration.set(ranges, true);
}

const tableField: StateField<DecorationSet> = StateField.define<DecorationSet>({
  create: (state: EditorState): DecorationSet => tables(state),
  update: (value: DecorationSet, transaction: Transaction): DecorationSet =>
    transaction.docChanged ||
    transaction.selection !== undefined ||
    syntaxTree(transaction.startState) !== syntaxTree(transaction.state)
      ? tables(transaction.state)
      : value,
  provide: (field: StateField<DecorationSet>): Extension => EditorView.decorations.from(field),
});
