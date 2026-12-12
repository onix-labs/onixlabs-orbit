import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Todo } from '@shared/todos/todo';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewTodos } from '../../../../core/platform/preview-todos';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import type { TodoCompletion } from '../../models/todo-completion';
import { TodoListPane } from './todo-list-pane';

function typeInto(element: HTMLElement | undefined, value: string): HTMLInputElement {
  const input: HTMLInputElement | null | undefined = element?.querySelector('input');
  if (input === null || input === undefined) {
    throw new Error('The field is missing.');
  }
  input.value = value;
  input.dispatchEvent(new Event('input'));
  return input;
}

describe('TodoListPane', (): void => {
  let fixture: ComponentFixture<TodoListPane>;
  let todos: ReadonlyArray<Todo>;
  let list: TodoListSummary | undefined;

  beforeEach(async (): Promise<void> => {
    const preview: PreviewTodos = new PreviewTodos();
    list = (await preview.getOverview()).lists[1];
    todos = await preview.listTodos({ listId: list?.id });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(TodoListPane);
    fixture.componentRef.setInput('heading', 'Shopping');
    fixture.componentRef.setInput(
      'todos',
      todos.filter((todo: Todo): boolean => todo.completedAt === undefined),
    );
    fixture.componentRef.setInput(
      'done',
      todos.filter((todo: Todo): boolean => todo.completedAt !== undefined),
    );
    fixture.componentRef.setInput('list', list);
    fixture.componentRef.setInput('today', '2026-11-20');
    await fixture.whenStable();
  });

  it('shows the open to-dos and folds the done ones away', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'todo-Oat milk')).toBeDefined();
    expect(queryByTestId(fixture, 'todo-Coffee beans')).toBeUndefined();
    queryByTestId(fixture, 'toggle-done')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'todo-Coffee beans')).toBeDefined();
  });

  it('previews what quick add understood, and adds the line on Enter', async (): Promise<void> => {
    const added: Array<string> = [];
    fixture.componentInstance.added.subscribe((text: string): void => {
      added.push(text);
    });
    const input: HTMLInputElement = typeInto(queryByTestId(fixture, 'quick-add'), 'Eggs every monday #dairy');
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'quick-add-preview')?.textContent).toContain('Every week on Monday');
    expect(queryByTestId(fixture, 'quick-add-preview')?.textContent).toContain('#dairy');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(added).toEqual(['Eggs every monday #dairy']);
    await fixture.whenStable();
    expect(input.value).toBe('');
  });

  it('reports a tick', (): void => {
    const completions: Array<TodoCompletion> = [];
    fixture.componentInstance.completion.subscribe((completion: TodoCompletion): void => {
      completions.push(completion);
    });
    queryByTestId(fixture, 'complete-Bread')?.querySelector('input')?.click();
    expect(completions).toEqual([
      { todoId: todos.find((todo: Todo): boolean => todo.title === 'Bread')?.id, isCompleted: true },
    ]);
  });

  it('says so when there is nothing to show', async (): Promise<void> => {
    fixture.componentRef.setInput('todos', []);
    fixture.componentRef.setInput('emptyText', 'Nothing is due today.');
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'todos-empty')?.textContent).toContain('Nothing is due today.');
  });

  it('groups the overdue to-dos at the top of Today, under their own heading', async (): Promise<void> => {
    const preview: PreviewTodos = new PreviewTodos();
    const today: string = '2026-11-20';
    const todayTodos: ReadonlyArray<Todo> = [
      ...(await preview.listTodos({ search: 'council' })).map((todo: Todo): Todo => ({
        ...todo,
        due: { date: '2026-11-19' },
      })),
      ...(await preview.listTodos({ search: 'dentist' })).map((todo: Todo): Todo => ({
        ...todo,
        due: { date: today },
      })),
    ];
    fixture.componentRef.setInput('todos', todayTodos);
    fixture.componentRef.setInput('separatesOverdue', true);
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'group-overdue')?.textContent).toContain('Overdue');
    expect(queryByTestId(fixture, 'todo-rows-overdue')?.textContent).toContain('Pay council tax');
    expect(queryByTestId(fixture, 'todo-rows-today')?.textContent).toContain('Call the dentist');
  });
});
