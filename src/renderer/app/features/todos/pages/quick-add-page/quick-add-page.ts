import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  signal,
  type Signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { Kbd } from '@pebble/components/kbd/kbd';
import { buildQuickAddRequest } from '@shared/todos/build-quick-add-request';
import type { CreateTodoRequest } from '@shared/todos/create-todo-request';
import { localDateOf } from '@shared/todos/local-date-of';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodosOverview } from '@shared/todos/todos-overview';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { QuickAddBox } from '../../components/quick-add-box/quick-add-box';

/**
 * The small quick-add window that the shortcut (or File › Quick Add To-do) opens over any app: one
 * line, read the same as the to-dos page's quick add. Enter adds it and closes the window; Esc
 * closes it. A to-do without a `/list` goes to the first list.
 */
@Component({
  selector: 'app-quick-add-page',
  imports: [Kbd, QuickAddBox],
  templateUrl: './quick-add-page.html',
  styleUrl: './quick-add-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'close()',
  },
})
export class QuickAddPage implements OnInit {
  protected readonly lists: WritableSignal<ReadonlyArray<TodoListSummary>> = signal<ReadonlyArray<TodoListSummary>>([]);
  protected readonly today: string = localDateOf(new Date());
  protected readonly problem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  private readonly box: Signal<QuickAddBox> = viewChild.required(QuickAddBox);

  public constructor(private readonly bridge: OrbitBridge) {
    afterNextRender((): void => {
      this.box().focus();
    });
  }

  public ngOnInit(): void {
    void this.load();
  }

  protected async add(text: string): Promise<void> {
    const request: CreateTodoRequest | undefined = buildQuickAddRequest(text, new Date(), this.lists(), {});
    if (request === undefined) {
      return;
    }
    try {
      await this.bridge.todos.createTodo(request);
      await this.close();
    } catch {
      this.problem.set('Orbit couldn’t add that to-do. Try again.');
    }
  }

  protected async close(): Promise<void> {
    await this.bridge.todos.closeQuickAdd();
  }

  private async load(): Promise<void> {
    const overview: TodosOverview = await this.bridge.todos.getOverview();
    this.lists.set(overview.lists);
  }
}
