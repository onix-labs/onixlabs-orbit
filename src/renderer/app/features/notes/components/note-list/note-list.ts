import { CdkFixedSizeVirtualScroll, CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, type Signal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import { ScrollArea } from '@pebble/components/scroll-area/scroll-area';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Tooltip } from '@pebble/components/tooltip/tooltip';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { NoteId } from '@shared/notes/note-id';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import type { NoteSummary } from '@shared/notes/note-summary';

import { AssistantLauncher } from '../../../../shared/ui/assistant-launcher/assistant-launcher';
import { attachedNote } from '../../services/attached-note';
import { NotesStore } from '../../services/notes-store';

const sorts: ReadonlyArray<NoteSort> = [NoteSort.Updated, NoteSort.Created, NoteSort.Title];
/** A row's height in rem; `.list__row` in the stylesheet keeps to it. */
const rowRems: number = 6;

function rootFontSize(): number {
  const size: number = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  return Number.isFinite(size) && size > 0 ? size : 16;
}

/**
 * The second pane: the notes the sidebar chose, searchable and sortable, with a preview of each.
 */
@Component({
  selector: 'app-note-list',
  imports: [
    AssistantLauncher,
    CdkFixedSizeVirtualScroll,
    CdkVirtualForOf,
    CdkVirtualScrollViewport,
    DatePipe,
    Button,
    EmptyState,
    Icon,
    List,
    ListItem,
    ScrollArea,
    Select,
    TextField,
    Tooltip,
  ],
  templateUrl: './note-list.html',
  styleUrl: './note-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoteList {
  protected readonly assistantPart: OrbitPartName = OrbitPartName.Notes;
  /** The open note, which the Ask button attaches to the question. */
  protected readonly openNote: Signal<AttachedItem | undefined>;
  protected readonly searchType: TextFieldType = TextFieldType.Search;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly sizes: typeof ButtonSize = ButtonSize;
  protected readonly sortOptions: ReadonlyArray<SelectOption> = [
    { value: NoteSort.Updated, label: 'Edited' },
    { value: NoteSort.Created, label: 'Created' },
    { value: NoteSort.Title, label: 'Title' },
  ];
  protected readonly notes: Signal<ReadonlyArray<NoteSummary>>;
  /** Each row's height in pixels (6rem, as the stylesheet draws it), which virtual scrolling needs. */
  protected readonly rowHeight: number = rowRems * rootFontSize();
  protected readonly heading: Signal<string>;
  protected readonly query: Signal<string>;
  protected readonly sort: Signal<NoteSort>;
  protected readonly openId: Signal<NoteId | undefined>;
  protected readonly isTrash: Signal<boolean>;
  protected readonly isSearching: Signal<boolean>;
  protected readonly isLoaded: Signal<boolean>;

  public constructor(
    private readonly store: NotesStore,
    private readonly confirm: PebbleConfirm,
  ) {
    this.notes = store.notes;
    this.openNote = computed<AttachedItem | undefined>((): AttachedItem | undefined => attachedNote(store.current()));
    this.heading = store.heading;
    this.query = store.query;
    this.sort = store.sort;
    this.isLoaded = store.isLoaded;
    this.openId = computed<NoteId | undefined>((): NoteId | undefined => store.current()?.id);
    this.isTrash = computed<boolean>((): boolean => store.filter().scope === NoteScope.Trash);
    this.isSearching = computed<boolean>((): boolean => store.query().trim() !== '');
  }

  protected readonly byId: (index: number, note: NoteSummary) => NoteId = (_index: number, note: NoteSummary): NoteId =>
    note.id;

  /** Loads the next page once the last rows are near. */
  protected onScrolled(firstIndex: number): void {
    const visible: number = Math.ceil(window.innerHeight / this.rowHeight);
    if (firstIndex + visible * 2 >= this.notes().length) {
      void this.store.loadMore();
    }
  }

  protected search(query: string): void {
    this.store.search(query);
  }

  protected async setSort(value: string): Promise<void> {
    const sort: NoteSort | undefined = sorts.find((each: NoteSort): boolean => each.valueOf() === value);
    if (sort !== undefined) {
      await this.store.setSort(sort);
    }
  }

  protected async open(id: NoteId): Promise<void> {
    await this.store.open(id);
  }

  protected async create(): Promise<void> {
    await this.store.create();
  }

  protected async emptyTrash(): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: 'Empty the trash?',
      message: 'Every note in the trash is deleted for good. This cannot be undone.',
      confirmLabel: 'Empty trash',
      destructive: true,
    });
    if (confirmed) {
      await this.store.emptyTrash();
    }
  }
}
