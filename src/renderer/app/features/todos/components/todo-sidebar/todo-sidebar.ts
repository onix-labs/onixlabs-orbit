import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Menu } from '@pebble/components/menu/menu';
import { MenuDivider } from '@pebble/components/menu-divider/menu-divider';
import { MenuHeader } from '@pebble/components/menu-header/menu-header';
import { MenuItem } from '@pebble/components/menu-item/menu-item';
import { MenuTrigger } from '@pebble/components/menu-trigger/menu-trigger';
import { NavItem } from '@pebble/components/nav-item/nav-item';
import { TextField } from '@pebble/components/text-field/text-field';
import type { SmartListCounts } from '@shared/todos/smart-list-counts';
import type { SmartListKind } from '@shared/todos/smart-list-kind';
import { TodoFileFormat } from '@shared/todos/todo-file-format';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodoQuery } from '@shared/todos/todo-query';

import { smartListEntries } from '../../models/smart-list-entries';
import type { SmartListEntry } from '../../models/smart-list-entry';
import { dropSmartLists } from '../../utils/drop-smart-lists';
import { todoDropKey } from '../../utils/todo-drop-key';
import type { NewListControls } from './new-list-controls';

/**
 * The to-dos part's sidebar: the smart lists and the user's lists with their open counts, a field
 * to add a list, the tags in use (each showing its to-dos), and import and export. A to-do dragged
 * from the list pane drops onto a list (moving it), Today or Tomorrow (due that day) or Flagged:
 * those entries carry a `data-todo-drop` key the pane reads where the drag ends, and the one a drag
 * is over lights up.
 */
@Component({
  selector: 'app-todo-sidebar',
  imports: [
    ReactiveFormsModule,
    Button,
    Icon,
    Menu,
    MenuDivider,
    MenuHeader,
    MenuItem,
    MenuTrigger,
    NavItem,
    TextField,
  ],
  templateUrl: './todo-sidebar.html',
  styleUrl: './todo-sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoSidebar {
  public readonly lists: InputSignal<ReadonlyArray<TodoListSummary>> = input.required<ReadonlyArray<TodoListSummary>>();
  public readonly counts: InputSignal<SmartListCounts> = input.required<SmartListCounts>();
  public readonly selection: InputSignal<TodoQuery> = input.required<TodoQuery>();
  /** Every tag on an open to-do, in order. */
  public readonly tags: InputSignal<ReadonlyArray<string>> = input<ReadonlyArray<string>>([]);
  /** The entry a dragged to-do is over, which lights up to say it takes the drop. */
  public readonly dropTarget: InputSignal<TodoQuery | undefined> = input<TodoQuery | undefined>(undefined);
  public readonly selected: OutputEmitterRef<TodoQuery> = output<TodoQuery>();
  public readonly listCreated: OutputEmitterRef<string> = output<string>();
  public readonly importFile: OutputEmitterRef<TodoFileFormat> = output<TodoFileFormat>();
  public readonly importService: OutputEmitterRef<void> = output();
  public readonly exportAll: OutputEmitterRef<TodoFileFormat> = output<TodoFileFormat>();

  protected readonly smartLists: ReadonlyArray<SmartListEntry> = smartListEntries;
  protected readonly formats: typeof TodoFileFormat = TodoFileFormat;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly isAdding: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly form: FormGroup<NewListControls>;
  protected readonly aimedKey: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const target: TodoQuery | undefined = this.dropTarget();
    return target === undefined ? undefined : todoDropKey(target);
  });

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.form = formBuilder.group<NewListControls>({ name: formBuilder.control<string>('') });
  }

  protected dropKeyOf(target: TodoQuery): string {
    return todoDropKey(target);
  }

  protected smartTarget(kind: SmartListKind): TodoQuery {
    return { smartList: kind };
  }

  protected listTarget(list: TodoListSummary): TodoQuery {
    return { listId: list.id };
  }

  protected takesDrops(kind: SmartListKind): boolean {
    return dropSmartLists.has(kind);
  }

  protected startAdding(): void {
    this.isAdding.set(true);
  }

  protected cancelAdding(): void {
    this.form.reset();
    this.isAdding.set(false);
  }

  protected addList(): void {
    const name: string = this.form.controls.name.value.trim();
    if (name !== '') {
      this.listCreated.emit(name);
    }
    this.cancelAdding();
  }
}
