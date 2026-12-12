import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  type Signal,
  signal,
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
import type { CaretPoint } from '../../editing/caret-point';
import { caretPointOf } from '../../editing/caret-point-of';
import { commandForShortcut } from '../../editing/command-for-shortcut';
import { completeLink } from '../../editing/complete-link';
import { continueList } from '../../editing/continue-list';
import type { EditorTool } from '../../editing/editor-tool';
import { editorTools } from '../../editing/editor-tools';
import { findLinkQuery } from '../../editing/find-link-query';
import type { LinkQuery } from '../../editing/link-query';
import type { MarkdownCommand } from '../../editing/markdown-command';
import type { TextEdit } from '../../editing/text-edit';
import { EditorMode } from '../../services/editor-mode';
import { NoteAttachments } from '../../services/note-attachments';
import type { NoteDraft } from '../../services/note-draft';
import { NotesStore } from '../../services/notes-store';
import { SaveState } from '../../services/save-state';
import { LinkSuggestions } from '../link-suggestions/link-suggestions';
import { MarkdownPreview } from '../markdown-preview/markdown-preview';
import { NotebookNameDialog } from '../notebook-name-dialog/notebook-name-dialog';
import type { NotebookNameData } from '../notebook-name-dialog/notebook-name-data';
import { RevisionSheet } from '../revision-sheet/revision-sheet';

const day: number = 24 * 60 * 60 * 1000;
const modeValues: ReadonlyArray<EditorMode> = [EditorMode.Write, EditorMode.Split, EditorMode.Preview];

/**
 * The third pane: the open note's title, notebook and tags, a Markdown source editor with a
 * formatting toolbar and shortcuts, a live preview beside it (or instead of it), `[[` link
 * suggestions, pasted and dropped images, attached files, the word count and where saving has got to.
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

  private readonly source: Signal<ElementRef<HTMLTextAreaElement> | undefined> =
    viewChild<ElementRef<HTMLTextAreaElement>>('source');
  private linkQuery: LinkQuery | undefined = undefined;
  private suggestionTicket: number = 0;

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
    this.backlinks = store.backlinks;
    this.wordCount = computed<number>((): number => countWords(this.draft()?.body() ?? ''));
    this.saveLabel = computed<string>((): string => this.describe(this.draft()?.state() ?? SaveState.Saved));
    this.titlePlaceholder = computed<string>((): string => deriveTitle('', this.draft()?.body() ?? ''));
    this.deletesOn = computed<Date | undefined>((): Date | undefined => {
      const trashedAt: string | undefined = this.note()?.trashedAt;
      return trashedAt === undefined ? undefined : new Date(Date.parse(trashedAt) + noteLimits.trashDays * day);
    });
    this.notebookOptions = computed<ReadonlyArray<SelectOption>>((): ReadonlyArray<SelectOption> =>
      store.notebookTree().map((node: NotebookNode): SelectOption => ({
        value: node.notebook.id,
        label: `${' '.repeat(node.depth)}${node.notebook.name}`,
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
    const area: HTMLTextAreaElement | undefined = this.source()?.nativeElement;
    if (area === undefined || this.isLocked()) {
      return;
    }
    this.write(area, applyMarkdownCommand(this.editOf(area), command));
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

  protected onSourceKeydown(event: KeyboardEvent): void {
    const area: HTMLTextAreaElement | undefined = this.source()?.nativeElement;
    if (area === undefined || this.isLocked()) {
      return;
    }
    if (this.suggestions().length > 0 && this.handleSuggestionKey(event)) {
      return;
    }
    const command: MarkdownCommand | undefined = commandForShortcut(event);
    if (command !== undefined) {
      event.preventDefault();
      this.write(area, applyMarkdownCommand(this.editOf(area), command));
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const next: TextEdit | undefined = continueList(this.editOf(area));
      if (next !== undefined) {
        event.preventDefault();
        this.write(area, next);
      }
    }
  }

  protected onInput(): void {
    const area: HTMLTextAreaElement | undefined = this.source()?.nativeElement;
    if (area !== undefined) {
      this.store.edit({ body: area.value });
      void this.updateSuggestions(area);
    }
  }

  protected onCaretMoved(): void {
    const area: HTMLTextAreaElement | undefined = this.source()?.nativeElement;
    if (area !== undefined) {
      void this.updateSuggestions(area);
    }
  }

  protected closeSuggestions(): void {
    this.suggestionTicket++;
    this.suggestions.set([]);
    this.linkQuery = undefined;
  }

  protected complete(link: NoteLink): void {
    const area: HTMLTextAreaElement | undefined = this.source()?.nativeElement;
    const query: LinkQuery | undefined = this.linkQuery;
    if (area !== undefined && query !== undefined) {
      this.write(area, completeLink(this.editOf(area), query, link.title));
      this.store.chooseLink(link);
    }
    this.closeSuggestions();
  }

  protected async onPaste(event: ClipboardEvent): Promise<void> {
    const images: ReadonlyArray<File> = [...(event.clipboardData?.files ?? [])].filter((file: File): boolean =>
      file.type.startsWith('image/'),
    );
    if (images.length > 0) {
      event.preventDefault();
      await this.insertImages(images);
    }
  }

  protected onDragOver(event: DragEvent): void {
    if ([...(event.dataTransfer?.items ?? [])].some((item: DataTransferItem): boolean => item.kind === 'file')) {
      event.preventDefault();
    }
  }

  /** Pictures dropped show in place; any other file becomes a chip that opens it. */
  protected async onDrop(event: DragEvent): Promise<void> {
    const files: ReadonlyArray<File> = [...(event.dataTransfer?.files ?? [])];
    if (files.length === 0) {
      return;
    }
    event.preventDefault();
    const images: ReadonlyArray<File> = files.filter((file: File): boolean => file.type.startsWith('image/'));
    const others: ReadonlyArray<File> = files.filter((file: File): boolean => !file.type.startsWith('image/'));
    if (images.length > 0) {
      await this.insertImages(images);
    }
    if (others.length > 0) {
      await this.insertFiles(async (): Promise<ReadonlyArray<string>> => this.attachments.attach(others));
    }
  }

  /** The toolbar's Attach Files button: the main process shows the file chooser. */
  protected async chooseFiles(): Promise<void> {
    await this.insertFiles(async (): Promise<ReadonlyArray<string>> => this.attachments.choose());
  }

  private async insertImages(images: ReadonlyArray<File>): Promise<void> {
    const area: HTMLTextAreaElement | undefined = this.source()?.nativeElement;
    if (area === undefined || this.isLocked()) {
      return;
    }
    try {
      const pieces: Array<string> = [];
      for (const image of images) {
        pieces.push(await this.store.attachImage(image, image.name === '' ? 'Pasted image' : image.name));
      }
      this.insert(area, pieces);
    } catch {
      this.toasts.show('That image could not be added.', Intent.Danger);
    }
  }

  private async insertFiles(keep: () => Promise<ReadonlyArray<string>>): Promise<void> {
    const area: HTMLTextAreaElement | undefined = this.source()?.nativeElement;
    if (area === undefined || this.isLocked()) {
      return;
    }
    try {
      this.insert(area, await keep());
    } catch {
      this.toasts.show('That file could not be attached.', Intent.Danger);
    }
  }

  private insert(area: HTMLTextAreaElement, pieces: ReadonlyArray<string>): void {
    if (pieces.length === 0) {
      return;
    }
    const edit: TextEdit = this.editOf(area);
    const inserted: string = pieces.join('\n');
    const caret: number = edit.selectionStart + inserted.length;
    this.write(area, {
      text: `${edit.text.slice(0, edit.selectionStart)}${inserted}${edit.text.slice(edit.selectionEnd)}`,
      selectionStart: caret,
      selectionEnd: caret,
    });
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

  private async updateSuggestions(area: HTMLTextAreaElement): Promise<void> {
    const query: LinkQuery | undefined =
      area.selectionStart === area.selectionEnd ? findLinkQuery(area.value, area.selectionStart) : undefined;
    if (query === undefined) {
      if (this.linkQuery !== undefined) {
        this.closeSuggestions();
      }
      return;
    }
    this.linkQuery = query;
    const ticket: number = ++this.suggestionTicket;
    const links: ReadonlyArray<NoteLink> = await this.store.suggestLinks(query.query);
    if (ticket !== this.suggestionTicket) {
      return;
    }
    this.suggestions.set(links);
    this.activeSuggestion.set(0);
    if (links.length > 0) {
      this.suggestionPoint.set(caretPointOf(area, query.start));
    }
  }

  private editOf(area: HTMLTextAreaElement): TextEdit {
    return { text: area.value, selectionStart: area.selectionStart, selectionEnd: area.selectionEnd };
  }

  /**
   * Puts an edit into the text box as if typed, so ⌘Z undoes it: only the part that changed is
   * replaced, through the browser's own editing command where it has one.
   */
  private write(area: HTMLTextAreaElement, edit: TextEdit): void {
    const before: string = area.value;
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
    area.focus();
    area.setSelectionRange(start, endBefore);
    // `execCommand` is the only way to change a text box that keeps the browser's undo history.
    // Where it is missing (jsdom), the value is set directly instead.
    let isTyped: boolean = false;
    try {
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      isTyped = document.execCommand('insertText', false, after.slice(start, endAfter));
    } catch {
      isTyped = false;
    }
    if (!isTyped || area.value !== after) {
      area.value = after;
    }
    area.setSelectionRange(edit.selectionStart, edit.selectionEnd);
    this.store.edit({ body: area.value });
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
