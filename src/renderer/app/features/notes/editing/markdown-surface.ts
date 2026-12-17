import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { syntaxHighlighting } from '@codemirror/language';
import { highlightSelectionMatches, search, searchKeymap } from '@codemirror/search';
import { Compartment, EditorSelection, EditorState, type Extension, Prec, Transaction } from '@codemirror/state';
import { drawSelection, EditorView, keymap, placeholder, type ViewUpdate } from '@codemirror/view';

import type { CaretLine } from './caret-line';
import type { CaretPoint } from './caret-point';
import type { NotePdfs } from '../pdfs/note-pdfs';
import { codeLanguageFor, stopWaitingForLanguages } from './code-languages';
import { editorFocus } from './editor-focus';
import { notePdfs } from './inline-pdfs';
import { notePictures, noPictures, setNotePictures } from './inline-pictures';
import { lineSeparatorOf } from './line-separator-of';
import { livePreview, wikiLinkAt } from './live-preview';
import type { NotePictures } from './note-pictures';
import { noteHighlightStyle } from './note-highlight-style';
import type { SurfaceHandlers } from './surface-handlers';
import type { TextEdit } from './text-edit';

/** How a {@link MarkdownSurface} starts. */
export interface SurfaceOptions {
  readonly parent: HTMLElement;
  readonly text: string;
  readonly livePreview: boolean;
  readonly placeholder: string;
  readonly label: string;
  readonly handlers: SurfaceHandlers;
  /** The note's pictures known so far; more arrive through {@link MarkdownSurface.setPictures}. */
  readonly pictures?: NotePictures;
  /** Where the note's PDFs are read from, to draw their pages; without it they stay links. */
  readonly pdfs?: NotePdfs;
}

/**
 * The note's editor: a CodeMirror view over the note's Markdown, with live preview (or, turned
 * off, the plain source), coloured code blocks, undo, find and the note's own handlers for keys,
 * pasting and dropping.
 *
 * The Markdown is kept byte for byte: line endings are left as they were (Windows `\r\n` notes stay
 * `\r\n`; a note mixing them keeps each one), and {@link text} returns exactly what was opened
 * until the user changes it. Edits from the formatting commands are given in {@link TextEdit}s over
 * the text with `\n` line breaks ({@link editOf}), the same positions CodeMirror uses.
 */
export class MarkdownSurface {
  public readonly view: EditorView;

  private readonly preview: Compartment = new Compartment();
  private readonly language: Compartment = new Compartment();
  private readonly attributes: Compartment = new Compartment();
  private readonly editable: Compartment = new Compartment();
  private currentAttributes: Readonly<Record<string, string>> = {};
  private currentPictures: NotePictures;
  private isEditable: boolean = true;
  private isLivePreview: boolean;
  private isSyncing: boolean = false;
  private isFocused: boolean = false;
  private readonly languagesLoaded: () => void = (): void => {
    this.view.dispatch({ effects: this.language.reconfigure(this.markdown()) });
  };

  public constructor(private readonly options: SurfaceOptions) {
    this.isLivePreview = options.livePreview;
    this.currentPictures = options.pictures ?? noPictures;
    this.view = new EditorView({ parent: options.parent, state: this.stateOf(options.text) });
  }

  /** The note's Markdown, exactly as it is. */
  public text(): string {
    return this.view.state.sliceDoc();
  }

  /** The text (with `\n` line breaks) and selection, for the formatting commands. */
  public editOf(): TextEdit {
    const { from, to } = this.view.state.selection.main;
    return { text: this.view.state.doc.toString(), selectionStart: from, selectionEnd: to };
  }

  /**
   * The caret's line, for spotting a `[[link` being typed; `undefined` while text is selected.
   * @returns Returns where the line starts, its text and the caret's place in it.
   */
  public caretLine(): CaretLine | undefined {
    const { from, to } = this.view.state.selection.main;
    if (from !== to) {
      return undefined;
    }
    const line: { readonly from: number; readonly text: string } = this.view.state.doc.lineAt(from);
    return { from: line.from, text: line.text, caret: from - line.from };
  }

  /**
   * Sets attributes on the editable element, such as the link suggestions' ARIA.
   * @param attributes The attributes.
   */
  public setAttributes(attributes: Readonly<Record<string, string>>): void {
    this.currentAttributes = attributes;
    this.view.dispatch({ effects: this.attributes.reconfigure(EditorView.contentAttributes.of(attributes)) });
  }

  /**
   * Draws the note's pictures that have arrived (or shows those that never will as missing).
   * @param pictures The pictures known so far.
   */
  public setPictures(pictures: NotePictures): void {
    if (pictures !== this.currentPictures) {
      this.currentPictures = pictures;
      this.view.dispatch({ effects: setNotePictures.of(pictures) });
    }
  }

  /**
   * Lets the user change the text, or not (while another note is on its way in).
   * @param isEditable Whether the text can be changed.
   */
  public setEditable(isEditable: boolean): void {
    if (isEditable !== this.isEditable) {
      this.isEditable = isEditable;
      this.view.dispatch({ effects: this.editable.reconfigure(this.editableExtension()) });
    }
  }

  /** Whether the user can change the text now. */
  public get canEdit(): boolean {
    return this.isEditable;
  }

  /**
   * Makes a formatting command's edit as if typed, so undo takes it back: only the part that
   * changed is replaced.
   * @param edit The text (with `\n` line breaks) and selection after the command.
   */
  public write(edit: TextEdit): void {
    const before: string = this.view.state.doc.toString();
    const after: string = edit.text;
    let start: number = 0;
    while (start < before.length && start < after.length && before[start] === after[start]) {
      start++;
    }
    let endBefore: number = before.length;
    let endAfter: number = after.length;
    while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
      endBefore--;
      endAfter--;
    }
    this.view.dispatch({
      changes: { from: start, to: endBefore, insert: this.toDocument(after.slice(start, endAfter)) },
      selection: EditorSelection.single(edit.selectionStart, edit.selectionEnd),
      userEvent: 'input',
      scrollIntoView: true,
    });
    this.view.focus();
  }

  /**
   * Puts text in place of the selection, as typed.
   * @param inserted The text, with any line breaks.
   */
  public insert(inserted: string): void {
    const text: string = inserted.replace(/\r\n?/g, '\n');
    const { from, to } = this.view.state.selection.main;
    this.view.dispatch({
      changes: { from, to, insert: this.toDocument(text) },
      selection: EditorSelection.cursor(from + text.length),
      userEvent: 'input.paste',
      scrollIntoView: true,
    });
    this.view.focus();
  }

  /**
   * Shows a note's text. A different note starts afresh (its own undo history); a change to the
   * same note made elsewhere (a ticked box in the preview, an agent's edit) replaces only what
   * changed, keeping the caret and undo, and is not reported back as an edit.
   * @param text The note's Markdown.
   * @param isNewNote Whether it is another note.
   */
  public show(text: string, isNewNote: boolean): void {
    if (!isNewNote && text === this.text()) {
      return;
    }
    const separator: string = lineSeparatorOf(text);
    if (isNewNote || separator !== this.view.state.lineBreak) {
      this.view.setState(this.stateOf(text));
      return;
    }
    const current: string = this.view.state.doc.toString();
    const next: string = separator === '\n' ? text : text.split(separator).join('\n');
    let start: number = 0;
    while (start < current.length && start < next.length && current[start] === next[start]) {
      start++;
    }
    let endCurrent: number = current.length;
    let endNext: number = next.length;
    while (endCurrent > start && endNext > start && current[endCurrent - 1] === next[endNext - 1]) {
      endCurrent--;
      endNext--;
    }
    this.isSyncing = true;
    try {
      this.view.dispatch({
        changes: { from: start, to: endCurrent, insert: this.toDocument(next.slice(start, endNext)) },
        annotations: Transaction.addToHistory.of(false),
      });
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Turns live preview on (symbols hide away from the caret) or off (the plain Markdown source).
   * @param isOn Whether it is on.
   */
  public setLivePreview(isOn: boolean): void {
    if (isOn !== this.isLivePreview) {
      this.isLivePreview = isOn;
      this.view.dispatch({ effects: this.preview.reconfigure(isOn ? livePreview() : []) });
    }
  }

  /**
   * Where a position is drawn, for the link suggestions.
   * @param at The position.
   * @returns Returns the point just below it, relative to the editor's parent.
   */
  public caretPoint(at: number): CaretPoint {
    const coords: { readonly left: number; readonly bottom: number } | null = this.view.coordsAtPos(at);
    const box: DOMRect = this.options.parent.getBoundingClientRect();
    if (coords === null) {
      return { top: 0, left: 0 };
    }
    return {
      top: coords.bottom - box.top,
      left: Math.max(0, Math.min(coords.left - box.left, box.width - 240)),
    };
  }

  public focus(): void {
    this.view.focus();
  }

  public destroy(): void {
    stopWaitingForLanguages(this.languagesLoaded);
    this.view.destroy();
  }

  private toDocument(text: string): ReturnType<EditorState['toText']> {
    const state: EditorState = this.view.state;
    return state.toText(state.lineBreak === '\n' ? text : text.replace(/\n/g, state.lineBreak));
  }

  private editableExtension(): Extension {
    return this.isEditable ? [] : [EditorView.editable.of(false), EditorState.readOnly.of(true)];
  }

  private markdown(): Extension {
    return markdown({
      base: markdownLanguage,
      addKeymap: false,
      codeLanguages: (info: string): ReturnType<typeof codeLanguageFor> =>
        info.trim() === '' ? null : codeLanguageFor(info, this.languagesLoaded),
    });
  }

  private stateOf(text: string): EditorState {
    const handlers: SurfaceHandlers = this.options.handlers;
    return EditorState.create({
      doc: text,
      extensions: [
        EditorState.lineSeparator.of(lineSeparatorOf(text)),
        Prec.highest(
          EditorView.domEventHandlers({
            keydown: (event: KeyboardEvent): boolean => handlers.keydown(event),
            paste: (event: ClipboardEvent): boolean => handlers.paste(event),
            drop: (event: DragEvent): boolean => handlers.drop(event),
            blur: (): boolean => {
              handlers.blurred();
              return false;
            },
            mousedown: (event: MouseEvent, view: EditorView): boolean => this.openLinkAt(event, view),
          }),
        ),
        history(),
        drawSelection(),
        EditorView.lineWrapping,
        placeholder(this.options.placeholder),
        EditorView.contentAttributes.of({ 'aria-label': this.options.label, spellcheck: 'true', autocapitalize: 'on' }),
        // Kept from note to note: a new note's state starts with the attributes already set.
        this.attributes.of(EditorView.contentAttributes.of(this.currentAttributes)),
        // A note opened while typing starts focused, so the caret's line shows its Markdown.
        editorFocus(this.isFocused),
        notePictures(this.currentPictures),
        notePdfs(this.options.pdfs),
        this.editable.of(this.editableExtension()),
        this.language.of(this.markdown()),
        syntaxHighlighting(noteHighlightStyle),
        this.preview.of(this.isLivePreview ? livePreview() : []),
        search({ top: true }),
        highlightSelectionMatches(),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        EditorView.updateListener.of((update: ViewUpdate): void => {
          if (update.docChanged && !this.isSyncing) {
            handlers.changed(update.state.sliceDoc());
          }
          if (update.focusChanged) {
            this.isFocused = update.view.hasFocus;
          }
          if (update.selectionSet || update.docChanged) {
            handlers.caretMoved();
          }
        }),
      ],
    });
  }

  /** ⌘-click (Ctrl-click) on a `[[link]]` opens its note. */
  private openLinkAt(event: MouseEvent, view: EditorView): boolean {
    if (!(event.metaKey || event.ctrlKey)) {
      return false;
    }
    const at: number | null = view.posAtCoords({ x: event.clientX, y: event.clientY });
    const title: string | undefined = at === null ? undefined : wikiLinkAt(view.state, at);
    if (title === undefined || title === '') {
      return false;
    }
    event.preventDefault();
    this.options.handlers.linkOpened(title);
    return true;
  }
}
