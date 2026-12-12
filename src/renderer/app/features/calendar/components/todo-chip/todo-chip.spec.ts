import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { TodoChip } from './todo-chip';

const invoice: CalendarTodo = { id: 'todo-1', title: 'Send invoice', due: { date: '2026-12-18', time: '15:00' } };

describe('TodoChip', (): void => {
  let fixture: ComponentFixture<TodoChip>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(TodoChip);
    fixture.componentRef.setInput('todo', invoice);
    fixture.componentRef.setInput('time', '15:00');
    await fixture.whenStable();
  });

  it('shows the to-do’s time and title, with an unticked box naming it', (): void => {
    const element: HTMLElement = hostElement(fixture);
    expect(element.textContent).toContain('15:00');
    expect(element.textContent).toContain('Send invoice');
    const tick: HTMLElement | undefined = queryByTestId(fixture, 'complete-todo');
    expect(tick?.getAttribute('aria-checked')).toBe('false');
    expect(tick?.getAttribute('aria-label')).toBe('Complete Send invoice');
  });

  it('asks to complete the to-do when its box is ticked', (): void => {
    const completed: Array<CalendarTodo> = [];
    fixture.componentInstance.complete.subscribe((todo: CalendarTodo): void => {
      completed.push(todo);
    });

    queryByTestId(fixture, 'complete-todo')?.click();

    expect(completed).toEqual([invoice]);
  });
});
