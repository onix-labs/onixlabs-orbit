import { CdkDrag, type CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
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
import type { ListSuggestion } from '@shared/todos/list-suggestion';
import { parseQuickAdd } from '@shared/todos/parse-quick-add';
import type { QuickAddResult } from '@shared/todos/quick-add-result';
import type { Todo } from '@shared/todos/todo';
import { TodoFileFormat } from '@shared/todos/todo-file-format';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoListLink } from '@shared/todos/todo-list-link';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { suggestLists } from '@shared/todos/suggest-lists';
import { TodoPriority } from '@shared/todos/todo-priority';

import { AssistantLauncher } from '../../../../shared/ui/assistant-launcher/assistant-launcher';
import type { ReorderMove } from '../../models/reorder-move';
import type { TodoCompletion } from '../../models/todo-completion';
import { describeDue } from '../../utils/describe-due';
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
  public readonly openTodoId: InputSignal<TodoId | undefined> = input<TodoId | undefined>(undefined);
  public readonly canReorder: InputSignal<boolean> = input<boolean>(false);
  public readonly today: InputSignal<string> = input.required<string>();
  public readonly emptyText: InputSignal<string> = input<string>('Add one above.');
  public readonly added: OutputEmitterRef<string> = output<string>();
  public readonly completion: OutputEmitterRef<TodoCompletion> = output<TodoCompletion>();
  public readonly opened: OutputEmitterRef<TodoId> = output<TodoId>();
  public readonly reordered: OutputEmitterRef<ReorderMove> = output<ReorderMove>();
  public readonly searched: OutputEmitterRef<string> = output<string>();
  public readonly settings: OutputEmitterRef<void> = output();
  public readonly exported: OutputEmitterRef<TodoFileFormat> = output<TodoFileFormat>();
  public readonly synced: OutputEmitterRef<void> = output();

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
  /** What quick add has understood so far, shown as chips under the field. */
  protected readonly preview: Signal<ReadonlyArray<string>>;
  /** The lists that could finish a `/list` being typed; Tab takes the first. */
  protected readonly suggestions: Signal<ReadonlyArray<ListSuggestion>>;
  private readonly listNames: Signal<ReadonlyArray<string>> = computed<ReadonlyArray<string>>(
    (): ReadonlyArray<string> => this.lists().map((list: TodoListSummary): string => list.name),
  );

  private readonly quickAddField: Signal<ElementRef<HTMLElement>> = viewChild.required('quickAdd', {
    read: ElementRef<HTMLElement>,
  });
  private readonly searchField: Signal<ElementRef<HTMLElement>> = viewChild.required('searchField', {
    read: ElementRef<HTMLElement>,
  });

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.form = formBuilder.group<QuickAddControls>({
      text: formBuilder.control<string>(''),
      search: formBuilder.control<string>(''),
    });
    const text: Signal<string> = toSignal(this.form.controls.text.valueChanges, { initialValue: '' });
    this.preview = computed<ReadonlyArray<string>>((): ReadonlyArray<string> => this.describe(text()));
    this.suggestions = computed<ReadonlyArray<ListSuggestion>>((): ReadonlyArray<ListSuggestion> =>
      suggestLists(text(), this.listNames()),
    );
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

  protected suggest(suggestion: ListSuggestion): void {
    this.form.controls.text.setValue(suggestion.text);
    this.focusQuickAdd();
  }

  /** Tab finishes a `/list` with the first list offered, and otherwise moves on as usual. */
  protected completeList(event: Event): void {
    const first: ListSuggestion | undefined = this.suggestions()[0];
    if (first !== undefined) {
      event.preventDefault();
      this.suggest(first);
    }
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

  protected drop(event: CdkDragDrop<ReadonlyArray<Todo>>): void {
    this.reordered.emit({ from: event.previousIndex, to: event.currentIndex });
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
    const parsed: QuickAddResult = parseQuickAdd(text, new Date(), this.listNames());
    const parts: Array<string> = [];
    if (parsed.list !== undefined) {
      parts.push(`In ${parsed.list}`);
    }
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
