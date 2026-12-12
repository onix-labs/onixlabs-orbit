import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Todo } from '@shared/todos/todo';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewTodos } from '../../../../core/platform/preview-todos';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { TodoRow } from './todo-row';

describe('TodoRow', (): void => {
  let fixture: ComponentFixture<TodoRow>;
  let todo: Todo;

  beforeEach(async (): Promise<void> => {
    const todos: ReadonlyArray<Todo> = await new PreviewTodos().listTodos({ search: 'passport' });
    const found: Todo | undefined = todos[0];
    if (found === undefined) {
      throw new Error('The sample to-do is missing.');
    }
    todo = found;
    fixture = TestBed.createComponent(TodoRow);
    fixture.componentRef.setInput('todo', todo);
    fixture.componentRef.setInput('today', todo.due?.date ?? '2026-11-20');
    await fixture.whenStable();
  });

  it('shows the title, when it is due, its steps and its flag', (): void => {
    const text: string = queryByTestId(fixture, 'todo-Renew passport')?.textContent ?? '';
    expect(text).toContain('Renew passport');
    expect(text).toContain('Today');
    expect(text).toContain('1 of 3');
    expect(queryByTestId(fixture, 'todo-Renew passport')?.querySelector('[aria-label="Flagged"]')).not.toBeNull();
  });

  it('says when a to-do not started yet starts', async (): Promise<void> => {
    fixture.componentRef.setInput('todo', { ...todo, startDate: '2026-11-21' });
    fixture.componentRef.setInput('today', '2026-11-20');
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'row-starts')?.textContent).toContain('Starts Tomorrow');

    fixture.componentRef.setInput('today', '2026-11-21');
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'row-starts')).toBeUndefined();
  });

  it('reports a tick and a click', (): void => {
    const events: Array<string> = [];
    fixture.componentInstance.toggled.subscribe((isDone: boolean): void => {
      events.push(`toggled ${String(isDone)}`);
    });
    fixture.componentInstance.opened.subscribe((): void => {
      events.push('opened');
    });
    queryByTestId(fixture, 'complete-Renew passport')?.querySelector('input')?.click();
    queryByTestId(fixture, 'open-Renew passport')?.click();
    expect(events).toEqual(['toggled true', 'opened']);
  });
});
