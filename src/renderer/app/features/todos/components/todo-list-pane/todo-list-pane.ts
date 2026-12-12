import { CdkDrag, type CdkDragDrop, type CdkDragEnd, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  Inject,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import { Kbd } from '@pebble/components/kbd/kbd';
import { Menu } from '@pebble/components/menu/menu';
import { MenuDivider } from '@pebble/components/menu-divider/menu-divider';
import { MenuItem } from '@pebble/components/menu-item/menu-item';
import { MenuTrigger } from '@pebble/components/menu-trigger/menu-trigger';
import { Notice } from '@pebble/components/notice/notice';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { describeRepeat } from '@shared/todos/describe-repeat';
import { parseQuickAdd } from '@shared/todos/parse-quick-add';
import type { QuickAddResult } from '@shared/todos/quick-add-result';
import type { Todo } from '@shared/todos/todo';
import { TodoFileFormat } from '@shared/todos/todo-file-format';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoListLink } from '@shared/todos/todo-list-link';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodoQuery } from '@shared/todos/todo-query';
import type { TodoSection } from '@shared/todos/todo-section';
import { TodoPriority } from '@shared/todos/todo-priority';

import { AssistantLauncher } from '../../../../shared/ui/assistant-launcher/assistant-launcher';
import type { ReorderMove } from '../../models/reorder-move';
import type { SectionMove } from '../../models/section-move';
import type { TodoArrangement } from '../../models/todo-arrangement';
import type { TodoDrop } from '../../models/todo-drop';
import type { TodoGroup } from '../../models/todo-group';
import type { TodoCompletion } from '../../models/todo-completion';
import { describeDue } from '../../utils/describe-due';
import { groupBySection } from '../../utils/group-by-section';
import { groupOverdue } from '../../utils/group-overdue';
import { todoDropTargetOf } from '../../utils/todo-drop-target-of';
import { TodoRow } from '../todo-row/todo-row';
import type { QuickAddControls } from './quick-add-controls';

/**
 * The to-dos showing: a heading, quick add (which shows what it understood as you type), search,
 * the open to-dos (dragged to reorder in a list) and the done ones folded away.
 */
@Component({
  selector: 'app-todo-list-pane',
  imports: [
    AssistantLauncher,
    ReactiveFormsModule,
    CdkDrag,
    CdkDropList,
    CdkDropListGroup,
    Button,
    Chip,
    EmptyState,
    Icon,
    Kbd,
    Menu,
    MenuDivider,
    MenuItem,
    MenuTrigger,
    Notice,
    TextField,
    TodoRow,
  ],
  templateUrl: './todo-list-pane.html',
  styleUrl: './todo-list-pane.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoListPane {
  protected readonly assistantPart: OrbitPartName = OrbitPartName.Todos;
  public readonly heading: InputSignal<string> = input.required<string>();
  public readonly icon: InputSignal<string> = input<string>('list');
  public readonly todos: InputSignal<ReadonlyArray<Todo>> = input.required<ReadonlyArray<Todo>>();
  public readonly done: InputSignal<ReadonlyArray<Todo>> = input<ReadonlyArray<Todo>>([]);
  public readonly lists: InputSignal<ReadonlyArray<TodoListSummary>> = input<ReadonlyArray<TodoListSummary>>([]);
  /** The list showing; none for a smart list. */
  public readonly list: InputSignal<TodoListSummary | undefined> = input<TodoListSummary | undefined>(undefined);
  /** The list's sections, in order; none outside a list. */
  public readonly sections: InputSignal<ReadonlyArray<TodoSection>> = input<ReadonlyArray<TodoSection>>([]);
  /** The tag showing on its own; none otherwise. */
  public readonly tag: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly openTodoId: InputSignal<TodoId | undefined> = input<TodoId | undefined>(undefined);
  public readonly canReorder: InputSignal<boolean> = input<boolean>(false);
  public readonly today: InputSignal<string> = input.required<string>();
  public readonly emptyText: InputSignal<string> = input<string>('Add one above.');
  /** Today shows its overdue to-dos together at the top, under their own heading. */
  public readonly separatesOverdue: InputSignal<boolean> = input<boolean>(false);
  public readonly added: OutputEmitterRef<string> = output<string>();
  public readonly completion: OutputEmitterRef<TodoCompletion> = output<TodoCompletion>();
  public readonly opened: OutputEmitterRef<TodoId> = output<TodoId>();
  public readonly reordered: OutputEmitterRef<ReorderMove> = output<ReorderMove>();
  /** A row dragged out onto the sidebar: onto a list, Today or Flagged. */
  public readonly dropped: OutputEmitterRef<TodoDrop> = output<TodoDrop>();
  public readonly searched: OutputEmitterRef<string> = output<string>();
  public readonly settings: OutputEmitterRef<void> = output();
  public readonly exported: OutputEmitterRef<TodoFileFormat> = output<TodoFileFormat>();
  public readonly synced: OutputEmitterRef<void> = output();
  public readonly tagRenamed: OutputEmitterRef<void> = output();
  public readonly sectionAdded: OutputEmitterRef<void> = output();
  public readonly sectionRenamed: OutputEmitterRef<TodoSection> = output<TodoSection>();
  public readonly sectionFolded: OutputEmitterRef<TodoSection> = output<TodoSection>();
  public readonly sectionMoved: OutputEmitterRef<SectionMove> = output<SectionMove>();
  public readonly sectionDeleted: OutputEmitterRef<TodoSection> = output<TodoSection>();
  /** A row dragged to a place in a list with sections. */
  public readonly arranged: OutputEmitterRef<TodoArrangement> = output<TodoArrangement>();
  public readonly tagDeleted: OutputEmitterRef<void> = output();

  protected readonly formats: typeof TodoFileFormat = TodoFileFormat;
  protected readonly searchType: TextFieldType = TextFieldType.Search;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly info: Intent = Intent.Info;
  protected readonly form: FormGroup<QuickAddControls>;
  protected readonly showDone: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly link: Signal<TodoListLink | undefined> = computed<TodoListLink | undefined>(
    (): TodoListLink | undefined => this.list()?.link,
  );
  protected readonly groups: Signal<ReadonlyArray<TodoGroup>> = computed<ReadonlyArray<TodoGroup>>(
    (): ReadonlyArray<TodoGroup> => {
      if (this.list() !== undefined && this.sections().length > 0) {
        return groupBySection(this.todos(), this.sections());
      }
      return this.separatesOverdue() ? groupOverdue(this.todos(), this.today()) : [{ key: 'all', todos: this.todos() }];
    },
  );
  /** What quick add has understood so far, shown as chips under the field. */
  protected readonly preview: Signal<ReadonlyArray<string>>;

  private readonly quickAddField: Signal<ElementRef<HTMLElement>> = viewChild.required('quickAdd', {
    read: ElementRef<HTMLElement>,
  });
  private readonly searchField: Signal<ElementRef<HTMLElement>> = viewChild.required('searchField', {
    read: ElementRef<HTMLElement>,
  });

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {
    this.form = formBuilder.group<QuickAddControls>({
      text: formBuilder.control<string>(''),
      search: formBuilder.control<string>(''),
    });
    const text: Signal<string> = toSignal(this.form.controls.text.valueChanges, { initialValue: '' });
    this.preview = computed<ReadonlyArray<string>>((): ReadonlyArray<string> => this.describe(text()));
  }

  /** Puts the cursor in quick add (N, ⌘N). */
  public focusQuickAdd(): void {
    this.quickAddField().nativeElement.querySelector('input')?.focus();
  }

  /** Puts the cursor in search (/, ⌘F). */
  public focusSearch(): void {
    this.searchField().nativeElement.querySelector('input')?.focus();
  }

  protected add(): void {
    const text: string = this.form.controls.text.value.trim();
    if (text !== '') {
      this.added.emit(text);
    }
    this.form.controls.text.setValue('');
  }

  protected search(): void {
    this.searched.emit(this.form.controls.search.value);
  }

  protected clearSearch(): void {
    this.form.controls.search.setValue('');
    this.searched.emit('');
  }

  protected toggle(todo: Todo, isCompleted: boolean): void {
    this.completion.emit({ todoId: todo.id, isCompleted });
  }

  protected drop(event: CdkDragDrop<ReadonlyArray<Todo>, ReadonlyArray<Todo>, Todo>, group: TodoGroup): void {
    if (!this.canReorder()) {
      return;
    }
    if (this.sections().length > 0) {
      this.arranged.emit({ todoId: event.item.data.id, sectionId: group.section?.id, index: event.currentIndex });
    } else if (event.previousContainer === event.container) {
      this.reordered.emit({ from: event.previousIndex, to: event.currentIndex });
    }
  }

  // The sidebar is another component, so where a drag ends is found from the point it ended at; the
  // drag preview lets the pointer through, so the entry under it is the one aimed at.
  protected dragEnded(todo: Todo, event: CdkDragEnd): void {
    const key: string | null | undefined = this.document
      .elementFromPoint(event.dropPoint.x, event.dropPoint.y)
      ?.closest('[data-todo-drop]')
      ?.getAttribute('data-todo-drop');
    const target: TodoQuery | undefined = key === null || key === undefined ? undefined : todoDropTargetOf(key);
    if (target !== undefined) {
      this.dropped.emit({ todoId: todo.id, target });
    }
  }

  protected listNameOf(todo: Todo): string | undefined {
    if (this.list() !== undefined) {
      return undefined;
    }
    return this.lists().find((list: TodoListSummary): boolean => list.id === todo.listId)?.name;
  }

  private describe(text: string): ReadonlyArray<string> {
    if (text.trim() === '') {
      return [];
    }
    const parsed: QuickAddResult = parseQuickAdd(text, new Date());
    const parts: Array<string> = [];
    if (parsed.due !== undefined) {
      parts.push(describeDue(parsed.due, this.today()));
    }
    if (parsed.repeat !== undefined) {
      parts.push(describeRepeat(parsed.repeat));
    }
    if (parsed.priority !== undefined && parsed.priority !== TodoPriority.None) {
      parts.push(`${parsed.priority} priority`);
    }
    if (parsed.isFlagged) {
      parts.push('Flagged');
    }
    parts.push(...parsed.tags.map((tag: string): string => `#${tag}`));
    return parts;
  }
}
