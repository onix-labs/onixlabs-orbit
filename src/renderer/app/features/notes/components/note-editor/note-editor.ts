import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  type Signal,
  signal,
  untracked,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import { Menu } from '@pebble/components/menu/menu';
import { MenuDivider } from '@pebble/components/menu-divider/menu-divider';
import { MenuItem } from '@pebble/components/menu-item/menu-item';
import { MenuTrigger } from '@pebble/components/menu-trigger/menu-trigger';
import { Notice } from '@pebble/components/notice/notice';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Toolbar } from '@pebble/components/toolbar/toolbar';
import { Tooltip } from '@pebble/components/tooltip/tooltip';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { countWords } from '@shared/notes/count-words';
import { deriveTitle } from '@shared/notes/derive-title';
import type { Note } from '@shared/notes/note';
import { NoteExportFormat } from '@shared/notes/note-export-format';
import type { NoteId } from '@shared/notes/note-id';
import { noteLimits } from '@shared/notes/note-limits';
import type { NoteLink } from '@shared/notes/note-link';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { NoteTemplate } from '@shared/notes/note-template';
import { titleKey } from '@shared/notes/title-key';
import { firstValueFrom } from 'rxjs';
import type { NotebookId } from '@shared/notes/notebook-id';
import type { NotebookNode } from '../../services/notebook-node';
import { normalizeTags } from '@shared/notes/normalize-tags';

import { applyMarkdownCommand } from '../../editing/apply-markdown-command';
import type { CaretLine } from '../../editing/caret-line';
import type { CaretPoint } from '../../editing/caret-point';
import { commandForShortcut } from '../../editing/command-for-shortcut';
import { completeLink } from '../../editing/complete-link';
import { continueList } from '../../editing/continue-list';
import type { EditorTool } from '../../editing/editor-tool';
import { editorTools } from '../../editing/editor-tools';
import { findLinkQuery } from '../../editing/find-link-query';
import { hasFormatting, htmlToMarkdown } from '../../editing/html-to-markdown';
import type { LinkQuery } from '../../editing/link-query';
import type { MarkdownCommand } from '../../editing/markdown-command';
import type { MarkdownSurface } from '../../editing/markdown-surface';
import { editTable, moveToCell } from '../../editing/markdown-table';
import type { SurfaceHandlers } from '../../editing/surface-handlers';
import { TableCommand } from '../../editing/table-command';
import type { TextEdit } from '../../editing/text-edit';
import { EditorMode } from '../../services/editor-mode';
import { NoteAttachments } from '../../services/note-attachments';
import type { NoteDraft } from '../../services/note-draft';
import { NotesStore } from '../../services/notes-store';
import { SaveState } from '../../services/save-state';
import { LinkSuggestions } from '../link-suggestions/link-suggestions';
import { MarkdownPreview } from '../markdown-preview/markdown-preview';
import { MarkdownSource } from '../markdown-source/markdown-source';
import { NotebookNameDialog } from '../notebook-name-dialog/notebook-name-dialog';
import type { NotebookNameData } from '../notebook-name-dialog/notebook-name-data';
import { RevisionSheet } from '../revision-sheet/revision-sheet';

const day: number = 24 * 60 * 60 * 1000;
/** Characters from which the rendered preview waits for a pause in typing (about 1,500 words). */
const longNote: number = 10_000;
const previewPause: number = 300;
const modeValues: ReadonlyArray<EditorMode> = [EditorMode.Write, EditorMode.Split, EditorMode.Preview];

/**
 * The third pane: the open note's title, notebook and tags, the note's editor (live preview in
 * place, or the plain Markdown source) with a formatting toolbar and shortcuts, a rendered preview
 * beside it (or instead of it), `[[` link suggestions, pasted and dropped images, attached files,
 * the word count and where saving has got to.
 */
@Component({
  selector: 'app-note-editor',
  imports: [
    DatePipe,
    Button,
    Chip,
    EmptyState,
    Icon,
    LinkSuggestions,
    MarkdownPreview,
    MarkdownSource,
    Menu,
    MenuDivider,
    MenuItem,
    MenuTrigger,
    Notice,
    RevisionSheet,
    SegmentedControl,
    Select,
    Toolbar,
    Tooltip,
  ],
  templateUrl: './note-editor.html',
  styleUrl: './note-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown)': 'onKeydown($event)',
  },
})
export class NoteEditor {
  protected readonly editorModes: typeof EditorMode = EditorMode;
  protected readonly formats: typeof NoteExportFormat = NoteExportFormat;
  protected readonly states: typeof NoteState = NoteState;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly sizes: typeof ButtonSize = ButtonSize;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly tools: ReadonlyArray<EditorTool> = editorTools;
  protected readonly tableCommands: typeof TableCommand = TableCommand;
  protected readonly modeOptions: ReadonlyArray<SegmentedOption> = [
    { value: EditorMode.Write, label: 'Write', icon: 'pencil' },
    { value: EditorMode.Split, label: 'Split', icon: 'layout-columns' },
    { value: EditorMode.Preview, label: 'Preview', icon: 'eye' },
  ];
  protected readonly suggestionListId: string = 'note-link-suggestions';

  protected readonly note: Signal<Note | undefined>;
  protected readonly draft: Signal<NoteDraft | undefined>;
  protected readonly mode: Signal<EditorMode>;
  protected readonly isFocused: Signal<boolean>;
  protected readonly isReadOnly: Signal<boolean>;
  /** Takes no typing: a note in the trash, or one being left while another opens. */
  protected readonly isLocked: Signal<boolean>;
  protected readonly isOpening: Signal<boolean>;
  protected readonly backlinks: Signal<ReadonlyArray<NoteSummary>>;
  protected readonly wordCount: Signal<number>;
  protected readonly saveLabel: Signal<string>;
  protected readonly titlePlaceholder: Signal<string>;
  protected readonly deletesOn: Signal<Date | undefined>;
  protected readonly notebookOptions: Signal<ReadonlyArray<SelectOption>>;
  protected readonly suggestions: WritableSignal<ReadonlyArray<NoteLink>> = signal<ReadonlyArray<NoteLink>>([]);
  protected readonly activeSuggestion: WritableSignal<number> = signal<number>(0);
  protected readonly suggestionPoint: WritableSignal<CaretPoint> = signal<CaretPoint>({ top: 0, left: 0 });
  protected readonly revisionsOpen: WritableSignal<boolean> = signal<boolean>(false);
  /** Whether the editor shows the plain Markdown rather than the live preview. */
  protected readonly showSource: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly sourceAttributes: Signal<Readonly<Record<string, string>>>;
  protected readonly handlers: SurfaceHandlers = {
    changed: (text: string): void => {
      this.store.edit({ body: text });
    },
    caretMoved: (): void => {
      void this.updateSuggestions();
    },
    keydown: (event: KeyboardEvent): boolean => this.onSourceKeydown(event),
    paste: (event: ClipboardEvent): boolean => this.onPaste(event),
    drop: (event: DragEvent): boolean => this.onDrop(event),
    blurred: (): void => {
      this.closeSuggestions();
    },
    linkOpened: (title: string): void => {
      void this.openLink(title);
    },
  };

  private readonly source: Signal<MarkdownSource | undefined> = viewChild<MarkdownSource>(MarkdownSource);
  private linkQuery: LinkQuery | undefined = undefined;
  private suggestionTicket: number = 0;
  /**
   * The body the rendered preview shows. A long note's preview catches up when typing pauses, so
   * rendering the whole note again never holds up a keystroke; a short note's follows each key.
   */
  protected readonly previewBody: WritableSignal<string> = signal<string>('');
  private previewNoteId: string | undefined = undefined;
  private previewTimer: ReturnType<typeof setTimeout> | undefined = undefined;

  public constructor(
    private readonly store: NotesStore,
    private readonly attachments: NoteAttachments,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
    private readonly dialogs: PebbleDialog,
  ) {
    this.note = store.current;
    this.draft = store.draft;
    this.mode = store.mode;
    this.isFocused = store.isFocused;
    this.isReadOnly = store.isReadOnly;
    this.isOpening = store.isOpening;
    this.isLocked = computed<boolean>((): boolean => this.isReadOnly() || this.isOpening());
    effect((): void => {
      const draft: NoteDraft | undefined = this.draft();
      const body: string = draft?.body() ?? '';
      untracked((): void => {
        this.showInPreview(draft?.noteId, body);
      });
    });
    inject(DestroyRef).onDestroy((): void => {
      clearTimeout(this.previewTimer);
    });
    this.backlinks = store.backlinks;
    this.wordCount = computed<number>((): number => countWords(this.draft()?.body() ?? ''));
    this.saveLabel = computed<string>((): string => this.describe(this.draft()?.state() ?? SaveState.Saved));
    this.titlePlaceholder = computed<string>((): string => deriveTitle('', this.draft()?.body() ?? ''));
    this.deletesOn = computed<Date | undefined>((): Date | undefined => {
      const trashedAt: string | undefined = this.note()?.trashedAt;
      return trashedAt === undefined ? undefined : new Date(Date.parse(trashedAt) + noteLimits.trashDays * day);
    });
    this.sourceAttributes = computed<Readonly<Record<string, string>>>((): Readonly<Record<string, string>> => {
      const isOpen: boolean = this.suggestions().length > 0;
      return {
        'data-testid': 'note-body',
        role: 'combobox',
        'aria-autocomplete': 'list',
        'aria-expanded': String(isOpen),
        ...(isOpen
          ? {
              'aria-controls': this.suggestionListId,
              'aria-activedescendant': `${this.suggestionListId}-${String(this.activeSuggestion())}`,
            }
          : {}),
      };
    });
    this.notebookOptions = computed<ReadonlyArray<SelectOption>>((): ReadonlyArray<SelectOption> =>
      store.notebookTree().map((node: NotebookNode): SelectOption => ({
        value: node.notebook.id,
        label: `${' '.repeat(node.depth)}${node.notebook.name}`,
      })),
    );
  }

  protected setTitle(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.store.edit({ title: event.target.value });
    }
  }

  protected setMode(value: string): void {
    const mode: EditorMode | undefined = modeValues.find((each: EditorMode): boolean => each.valueOf() === value);
    if (mode !== undefined) {
      this.store.mode.set(mode);
    }
  }

  protected toggleFocus(): void {
    this.store.isFocused.update((isFocused: boolean): boolean => !isFocused);
  }

  protected async togglePin(): Promise<void> {
    await this.store.togglePin();
  }

  protected async setState(state: NoteState): Promise<void> {
    await this.store.setState(state);
  }

  protected async deleteForever(): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: 'Delete this note for good?',
      message: 'It cannot be restored afterwards.',
      confirmLabel: 'Delete for good',
      destructive: true,
    });
    if (confirmed) {
      await this.store.deleteForever();
    }
  }

  protected async exportAs(format: NoteExportFormat): Promise<void> {
    await this.store.exportNote(format);
  }

  protected async print(): Promise<void> {
    await this.store.printNote();
  }

  protected async saveAsTemplate(): Promise<void> {
    const data: NotebookNameData = {
      heading: 'Save as template',
      name: this.note()?.title ?? '',
      confirmLabel: 'Save',
      placeholder: 'Weekly review',
    };
    const name: string | undefined = await firstValueFrom(
      this.dialogs.open<string, NotebookNameData, NotebookNameDialog>(NotebookNameDialog, {
        data,
        label: data.heading,
        width: '26rem',
      }).closed,
    );
    if (name === undefined) {
      return;
    }
    const isTaken: boolean = this.store
      .templates()
      .some((template: NoteTemplate): boolean => titleKey(template.name) === titleKey(name));
    const confirmed: boolean =
      !isTaken ||
      (await this.confirm.ask({
        heading: `Replace the template “${name}”?`,
        message: 'Notes already made from it stay as they are.',
        confirmLabel: 'Replace',
      }));
    if (confirmed) {
      await this.store.saveAsTemplate(name);
    }
  }

  protected async move(value: string): Promise<void> {
    const node: NotebookNode | undefined = this.store
      .notebookTree()
      .find((each: NotebookNode): boolean => each.notebook.id === value);
    const id: NotebookId | undefined = node?.notebook.id;
    if (id !== undefined && id !== this.note()?.notebookId) {
      await this.store.moveTo(id);
    }
  }

  protected addTag(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    event.preventDefault();
    const typed: ReadonlyArray<string> = event.target.value.split(',');
    event.target.value = '';
    const tags: ReadonlyArray<string> = normalizeTags([...(this.draft()?.tags() ?? []), ...typed]);
    this.store.edit({ tags });
  }

  protected removeTag(tag: string): void {
    this.store.edit({ tags: (this.draft()?.tags() ?? []).filter((each: string): boolean => each !== tag) });
  }

  protected async open(id: NoteId): Promise<void> {
    await this.store.open(id);
  }

  protected async create(): Promise<void> {
    await this.store.create();
  }

  protected async openLink(title: string): Promise<void> {
    await this.store.openLink(title);
  }

  protected toggleTask(index: number): void {
    this.store.toggleTask(index);
  }

  protected run(command: MarkdownCommand): void {
    const surface: MarkdownSurface | undefined = this.surface();
    if (surface === undefined || this.isLocked()) {
      return;
    }
    surface.write(applyMarkdownCommand(surface.editOf(), command));
  }

  /** The table menu: changes the table around the caret, or says why it cannot. */
  protected runTable(command: TableCommand): void {
    const surface: MarkdownSurface | undefined = this.surface();
    if (surface === undefined || this.isLocked()) {
      return;
    }
    const edit: TextEdit | undefined = editTable(surface.editOf(), command);
    if (edit === undefined) {
      this.toasts.show(this.tableProblem(command), Intent.Info);
      surface.focus();
      return;
    }
    surface.write(edit);
  }

  protected toggleSource(): void {
    this.showSource.update((isShown: boolean): boolean => !isShown);
    this.surface()?.focus();
  }

  /** Shortcuts that work anywhere in the editor: save, focus mode. */
  protected onKeydown(event: KeyboardEvent): void {
    const isCommand: boolean = event.metaKey || event.ctrlKey;
    if (isCommand && event.code === 'KeyS') {
      event.preventDefault();
      void this.store.save();
    } else if (isCommand && event.code === 'Period' && !event.shiftKey) {
      event.preventDefault();
      this.toggleFocus();
    } else if (event.key === 'Escape' && this.isFocused() && this.suggestions().length === 0) {
      this.store.isFocused.set(false);
    }
  }

  protected closeSuggestions(): void {
    this.suggestionTicket++;
    this.suggestions.set([]);
    this.linkQuery = undefined;
  }

  protected complete(link: NoteLink): void {
    const surface: MarkdownSurface | undefined = this.surface();
    const query: LinkQuery | undefined = this.linkQuery;
    if (surface !== undefined && query !== undefined) {
      surface.write(completeLink(surface.editOf(), query, link.title));
      this.store.chooseLink(link);
    }
    this.closeSuggestions();
  }

  protected onDragOver(event: DragEvent): void {
    if ([...(event.dataTransfer?.items ?? [])].some((item: DataTransferItem): boolean => item.kind === 'file')) {
      event.preventDefault();
    }
  }

  /** The toolbar's Attach Files button: the main process shows the file chooser. */
  protected async chooseFiles(): Promise<void> {
    await this.insertFiles(async (): Promise<ReadonlyArray<string>> => this.attachments.choose());
  }

  /** Keys in the editor: link suggestions, formatting shortcuts, Tab between table cells, lists. */
  private onSourceKeydown(event: KeyboardEvent): boolean {
    const surface: MarkdownSurface | undefined = this.surface();
    if (surface === undefined || this.isLocked()) {
      return false;
    }
    if (this.suggestions().length > 0 && this.handleSuggestionKey(event)) {
      return true;
    }
    const command: MarkdownCommand | undefined = commandForShortcut(event);
    if (command !== undefined) {
      event.preventDefault();
      surface.write(applyMarkdownCommand(surface.editOf(), command));
      return true;
    }
    const isPlain: boolean = !event.metaKey && !event.ctrlKey && !event.altKey;
    let next: TextEdit | undefined = undefined;
    if (event.key === 'Tab' && isPlain) {
      next = moveToCell(surface.editOf(), event.shiftKey);
    } else if (event.key === 'Enter' && isPlain && !event.shiftKey) {
      next = continueList(surface.editOf());
    }
    if (next === undefined) {
      return false;
    }
    event.preventDefault();
    surface.write(next);
    return true;
  }

  /**
   * Pasted pictures are kept with the note; pasted web content becomes clean Markdown (see
   * {@link htmlToMarkdown}); anything else is pasted as plain text.
   */
  private onPaste(event: ClipboardEvent): boolean {
    const surface: MarkdownSurface | undefined = this.surface();
    const data: DataTransfer | null = event.clipboardData;
    if (surface === undefined || data === null || this.isLocked()) {
      return false;
    }
    const images: ReadonlyArray<File> = [...data.files].filter((file: File): boolean => file.type.startsWith('image/'));
    if (images.length > 0) {
      event.preventDefault();
      void this.insertImages(images);
      return true;
    }
    const html: string = data.getData('text/html');
    const plain: string = data.getData('text/plain');
    const text: string = html !== '' && hasFormatting(html) ? htmlToMarkdown(html) : plain;
    if (text === '') {
      return false;
    }
    event.preventDefault();
    surface.insert(text);
    return true;
  }

  /** Pictures dropped show in place; any other file becomes a chip that opens it. */
  private onDrop(event: DragEvent): boolean {
    const files: ReadonlyArray<File> = [...(event.dataTransfer?.files ?? [])];
    if (files.length === 0 || this.isLocked()) {
      return false;
    }
    event.preventDefault();
    const surface: MarkdownSurface | undefined = this.surface();
    // Where the files were let go; a drop from outside the text (or a script) keeps the caret.
    const box: DOMRect | undefined = surface?.view.contentDOM.getBoundingClientRect();
    const isOverText: boolean =
      box !== undefined &&
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    const at: number | null | undefined = isOverText
      ? surface?.view.posAtCoords({ x: event.clientX, y: event.clientY })
      : undefined;
    if (surface !== undefined && at !== null && at !== undefined) {
      surface.view.dispatch({ selection: { anchor: at } });
    }
    void this.dropFiles(files);
    return true;
  }

  private async dropFiles(files: ReadonlyArray<File>): Promise<void> {
    const images: ReadonlyArray<File> = files.filter((file: File): boolean => file.type.startsWith('image/'));
    const others: ReadonlyArray<File> = files.filter((file: File): boolean => !file.type.startsWith('image/'));
    if (images.length > 0) {
      await this.insertImages(images);
    }
    if (others.length > 0) {
      await this.insertFiles(async (): Promise<ReadonlyArray<string>> => this.attachments.attach(others));
    }
  }

  private async insertImages(images: ReadonlyArray<File>): Promise<void> {
    if (this.surface() === undefined || this.isLocked()) {
      return;
    }
    try {
      const pieces: Array<string> = [];
      for (const image of images) {
        pieces.push(await this.store.attachImage(image, image.name === '' ? 'Pasted image' : image.name));
      }
      this.insert(pieces);
    } catch {
      this.toasts.show('That image could not be added.', Intent.Danger);
    }
  }

  private async insertFiles(keep: () => Promise<ReadonlyArray<string>>): Promise<void> {
    if (this.surface() === undefined || this.isLocked()) {
      return;
    }
    try {
      this.insert(await keep());
    } catch {
      this.toasts.show('That file could not be attached.', Intent.Danger);
    }
  }

  private insert(pieces: ReadonlyArray<string>): void {
    if (pieces.length > 0) {
      this.surface()?.insert(pieces.join('\n'));
    }
  }

  private handleSuggestionKey(event: KeyboardEvent): boolean {
    const count: number = this.suggestions().length;
    switch (event.key) {
      case 'ArrowDown':
        this.activeSuggestion.update((index: number): number => (index + 1) % count);
        break;
      case 'ArrowUp':
        this.activeSuggestion.update((index: number): number => (index - 1 + count) % count);
        break;
      case 'Enter':
      case 'Tab': {
        const link: NoteLink | undefined = this.suggestions()[this.activeSuggestion()];
        if (link === undefined) {
          return false;
        }
        this.complete(link);
        break;
      }
      case 'Escape':
        this.closeSuggestions();
        break;
      default:
        return false;
    }
    event.preventDefault();
    return true;
  }

  private async updateSuggestions(): Promise<void> {
    const surface: MarkdownSurface | undefined = this.surface();
    const line: CaretLine | undefined = surface?.caretLine();
    const found: LinkQuery | undefined = line === undefined ? undefined : findLinkQuery(line.text, line.caret);
    if (surface === undefined || line === undefined || found === undefined) {
      if (this.linkQuery !== undefined) {
        this.closeSuggestions();
      }
      return;
    }
    const query: LinkQuery = { start: line.from + found.start, query: found.query };
    this.linkQuery = query;
    const ticket: number = ++this.suggestionTicket;
    const links: ReadonlyArray<NoteLink> = await this.store.suggestLinks(query.query);
    if (ticket !== this.suggestionTicket) {
      return;
    }
    this.suggestions.set(links);
    this.activeSuggestion.set(0);
    if (links.length > 0) {
      this.suggestionPoint.set(surface.caretPoint(query.start));
    }
  }

  private showInPreview(noteId: string | undefined, body: string): void {
    clearTimeout(this.previewTimer);
    if (noteId !== this.previewNoteId || body.length < longNote) {
      this.previewNoteId = noteId;
      this.previewBody.set(body);
      return;
    }
    this.previewTimer = setTimeout((): void => {
      this.previewBody.set(body);
    }, previewPause);
  }

  private surface(): MarkdownSurface | undefined {
    return this.source()?.editor;
  }

  private tableProblem(command: TableCommand): string {
    switch (command) {
      case TableCommand.RemoveRow:
        return 'Put the caret in a row below the header to remove it.';
      case TableCommand.RemoveColumn:
        return 'A table needs at least one column.';
      case TableCommand.AddRow:
      case TableCommand.AddColumn:
        return 'Put the caret in a table first.';
    }
  }

  private describe(state: SaveState): string {
    switch (state) {
      case SaveState.Saved:
        return 'Saved';
      case SaveState.Pending:
        return 'Editing…';
      case SaveState.Saving:
        return 'Saving…';
      case SaveState.Failed:
        return 'Not saved yet, trying again';
    }
  }
}
