import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Menu } from '@pebble/components/menu/menu';
import { MenuDivider } from '@pebble/components/menu-divider/menu-divider';
import { MenuItem } from '@pebble/components/menu-item/menu-item';
import { MenuTrigger } from '@pebble/components/menu-trigger/menu-trigger';
import { NavItem } from '@pebble/components/nav-item/nav-item';
import { ScrollArea } from '@pebble/components/scroll-area/scroll-area';
import { Tooltip } from '@pebble/components/tooltip/tooltip';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { ImportSource } from '@shared/notes/import-source';
import type { NoteId } from '@shared/notes/note-id';
import { NoteScope } from '@shared/notes/note-scope';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';
import type { NoteTemplate } from '@shared/notes/note-template';
import type { TagCount } from '@shared/notes/tag-count';
import { formatBytes } from '@shared/downloads/format-bytes';
import type { AttachmentUsage } from '@shared/notes/attachment-usage';
import { firstValueFrom } from 'rxjs';

import type { NoteFilter } from '../../services/note-filter';
import type { NotebookNode } from '../../services/notebook-node';
import { NoteAttachments } from '../../services/note-attachments';
import { NotesStore } from '../../services/notes-store';
import { NotebookNameDialog } from '../notebook-name-dialog/notebook-name-dialog';
import type { NotebookNameData } from '../notebook-name-dialog/notebook-name-data';
import { TemplateSheet } from '../template-sheet/template-sheet';

/**
 * The first pane: the everyday list, the archive and the trash, pinned notes, the notebook tree
 * and tags, with import and export.
 */
@Component({
  selector: 'app-notes-sidebar',
  imports: [Button, Icon, Menu, MenuDivider, MenuItem, MenuTrigger, NavItem, ScrollArea, TemplateSheet, Tooltip],
  templateUrl: './notes-sidebar.html',
  styleUrl: './notes-sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotesSidebar implements OnInit {
  protected readonly scopes: typeof NoteScope = NoteScope;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly sizes: typeof ButtonSize = ButtonSize;
  protected readonly filter: Signal<NoteFilter>;
  protected readonly pinned: Signal<ReadonlyArray<NoteSummary>>;
  protected readonly tree: Signal<ReadonlyArray<NotebookNode>>;
  protected readonly tags: Signal<ReadonlyArray<TagCount>>;
  protected readonly openId: Signal<NoteId | undefined>;
  /** "3 attached files, 4.2 MB", or nothing before the figure arrives or while there are none. */
  protected readonly usage: Signal<string>;
  protected readonly templates: Signal<ReadonlyArray<NoteTemplate>>;
  protected readonly isMac: Signal<boolean>;
  protected readonly templatesOpen: WritableSignal<boolean> = signal<boolean>(false);

  public constructor(
    private readonly store: NotesStore,
    private readonly attachments: NoteAttachments,
    private readonly dialogs: PebbleDialog,
    private readonly confirm: PebbleConfirm,
  ) {
    this.filter = store.filter;
    this.pinned = store.pinned;
    this.tree = store.notebookTree;
    this.tags = store.tags;
    this.templates = store.templates;
    this.isMac = store.isMac;
    this.openId = computed<NoteId | undefined>((): NoteId | undefined => store.current()?.id);
    this.usage = computed<string>((): string => {
      const usage: AttachmentUsage | undefined = attachments.usage();
      if (usage === undefined || usage.files === 0) {
        return '';
      }
      const files: string = usage.files === 1 ? '1 attached file' : `${String(usage.files)} attached files`;
      return `${files}, ${formatBytes(usage.bytes)}`;
    });
  }

  public ngOnInit(): void {
    void this.attachments.refreshUsage();
  }

  protected isScope(scope: NoteScope): boolean {
    const filter: NoteFilter = this.filter();
    return filter.scope === scope && filter.notebookId === undefined && filter.tag === undefined;
  }

  protected async chooseScope(scope: NoteScope): Promise<void> {
    await this.store.chooseScope(scope);
  }

  protected async chooseNotebook(notebook: Notebook): Promise<void> {
    await this.store.chooseNotebook(notebook.id);
  }

  protected async chooseTag(tag: string): Promise<void> {
    await this.store.chooseTag(tag);
  }

  protected async open(id: NoteId): Promise<void> {
    await this.store.open(id);
  }

  protected async create(): Promise<void> {
    await this.store.create();
  }

  protected async openToday(): Promise<void> {
    await this.store.openToday();
  }

  protected async createFromTemplate(id: number): Promise<void> {
    await this.store.createFromTemplate(id);
  }

  protected async newNotebook(parent?: Notebook): Promise<void> {
    const name: string | undefined = await this.askName({
      heading: parent === undefined ? 'New notebook' : `New section in ${parent.name}`,
      name: '',
      confirmLabel: 'Create',
    });
    if (name !== undefined) {
      await this.store.createNotebook(name, parent?.id);
    }
  }

  protected async rename(notebook: Notebook): Promise<void> {
    const name: string | undefined = await this.askName({
      heading: 'Rename notebook',
      name: notebook.name,
      confirmLabel: 'Rename',
    });
    if (name !== undefined && name !== notebook.name) {
      await this.store.renameNotebook(notebook.id, name);
    }
  }

  protected async remove(notebook: Notebook): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: `Delete ${notebook.name}?`,
      message:
        'The notebook and its sections go, and their notes move to the trash, where you can restore them for 30 days.',
      confirmLabel: 'Delete notebook',
      destructive: true,
    });
    if (confirmed) {
      await this.store.deleteNotebook(notebook.id);
    }
  }

  protected async exportNotebook(notebook: Notebook): Promise<void> {
    await this.store.exportNotes(notebook.id);
  }

  protected async exportAll(): Promise<void> {
    await this.store.exportNotes(undefined);
  }

  protected async importFolder(): Promise<void> {
    await this.store.importNotes(ImportSource.Folder);
  }

  protected async importNotion(): Promise<void> {
    await this.store.importNotes(ImportSource.Notion);
  }

  protected async importEvernote(): Promise<void> {
    await this.store.importNotes(ImportSource.Evernote);
  }

  protected async importAppleNotes(): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: 'Import from Apple Notes?',
      message:
        'Orbit reads the notes in the Notes app on this Mac and copies them into an “Apple Notes” notebook; nothing in Notes changes. macOS asks first whether Orbit may control Notes. Titles, text, lists, tables, links, dates and folders come across, and pictures where Notes includes them. Locked notes, drawings, scanned documents and other attachments, and ticks on checklists do not; locked notes are listed as left out.',
      confirmLabel: 'Import',
    });
    if (confirmed) {
      await this.store.importNotes(ImportSource.AppleNotes);
    }
  }

  protected isNotebook(id: NotebookId): boolean {
    return this.filter().notebookId === id;
  }

  protected isTag(tag: string): boolean {
    return this.filter().tag === tag;
  }

  private async askName(data: NotebookNameData): Promise<string | undefined> {
    return firstValueFrom(
      this.dialogs.open<string, NotebookNameData, NotebookNameDialog>(NotebookNameDialog, {
        data,
        label: data.heading,
        width: '26rem',
      }).closed,
    );
  }
}
