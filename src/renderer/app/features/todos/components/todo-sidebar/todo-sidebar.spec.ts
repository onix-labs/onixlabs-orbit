import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodoQuery } from '@shared/todos/todo-query';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewTodos } from '../../../../core/platform/preview-todos';
import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { TodoSidebar } from './todo-sidebar';

describe('TodoSidebar', (): void => {
  let fixture: ComponentFixture<TodoSidebar>;
  let lists: ReadonlyArray<TodoListSummary>;

  beforeEach(async (): Promise<void> => {
    lists = (await new PreviewTodos().getOverview()).lists;
    fixture = TestBed.createComponent(TodoSidebar);
    fixture.componentRef.setInput('lists', lists);
    fixture.componentRef.setInput('counts', {
      today: 2,
      overdue: 1,
      tomorrow: 4,
      upcoming: 3,
      flagged: 2,
      completed: 1,
      anytime: 3,
      all: 8,
    });
    fixture.componentRef.setInput('selection', { smartList: SmartListKind.Today });
    await fixture.whenStable();
  });

  it('shows the smart lists with counts and the lists, marking the one showing', (): void => {
    expect(queryByTestId(fixture, 'smart-today')?.getAttribute('aria-current')).toBe('page');
    expect(queryByTestId(fixture, 'smart-upcoming')?.textContent).toContain('3');
    expect(queryByTestId(fixture, 'smart-overdue')?.textContent).toContain('Overdue');
    expect(queryByTestId(fixture, 'smart-tomorrow')?.textContent).toContain('Tomorrow');
    expect(queryByTestId(fixture, 'smart-tomorrow')?.textContent).toContain('4');
    expect(queryByTestId(fixture, 'list-Shopping')?.textContent).toContain('Shopping');
    expect(queryByTestId(fixture, 'list-Shopping')?.querySelector('pebble-icon[name="cloud"]')).not.toBeNull();
  });

  it('asks for the list chosen', (): void => {
    const chosen: Array<TodoQuery> = [];
    fixture.componentInstance.selected.subscribe((query: TodoQuery): void => {
      chosen.push(query);
    });
    queryByTestId(fixture, 'list-Work')?.click();
    expect(chosen).toEqual([{ listId: lists[2]?.id }]);
  });

  it('lists the tags, and asks for a tag’s to-dos when one is chosen', async (): Promise<void> => {
    const chosen: Array<TodoQuery> = [];
    fixture.componentInstance.selected.subscribe((query: TodoQuery): void => {
      chosen.push(query);
    });
    fixture.componentRef.setInput('tags', ['health', 'money']);
    await fixture.whenStable();

    queryByTestId(fixture, 'tag-money')?.click();
    fixture.componentRef.setInput('selection', { tag: 'money' });
    await fixture.whenStable();

    expect(chosen).toEqual([{ tag: 'money' }]);
    expect(queryByTestId(fixture, 'tag-money')?.getAttribute('aria-current')).toBe('page');
    expect(queryByTestId(fixture, 'tag-health')?.getAttribute('aria-current')).toBeNull();
  });

  it('takes dropped to-dos on each list, Today, Tomorrow and Flagged', (): void => {
    const keys: ReadonlyArray<string | null> = [...hostElement(fixture).querySelectorAll('[data-todo-drop]')].map(
      (element: Element): string | null => element.getAttribute('data-todo-drop'),
    );
    expect(keys).toEqual([
      'smart:today',
      'smart:tomorrow',
      'smart:flagged',
      ...lists.map((list: TodoListSummary): string => `list:${list.id}`),
    ]);
  });

  it('lights up the entry a dragged to-do is over, and only that one', async (): Promise<void> => {
    function aimed(): ReadonlyArray<string | null> {
      return [...hostElement(fixture).querySelectorAll('.sidebar__drop--aimed')].map(
        (element: Element): string | null => element.getAttribute('data-todo-drop'),
      );
    }

    fixture.componentRef.setInput('dropTarget', { smartList: SmartListKind.Tomorrow });
    await fixture.whenStable();
    expect(aimed()).toEqual(['smart:tomorrow']);

    fixture.componentRef.setInput('dropTarget', { listId: lists[1]?.id });
    await fixture.whenStable();
    expect(aimed()).toEqual([`list:${lists[1]?.id ?? ''}`]);

    fixture.componentRef.setInput('dropTarget', undefined);
    await fixture.whenStable();
    expect(aimed()).toEqual([]);
  });

  it('adds a list by name', async (): Promise<void> => {
    const created: Array<string> = [];
    fixture.componentInstance.listCreated.subscribe((name: string): void => {
      created.push(name);
    });
    queryByTestId(fixture, 'new-list')?.click();
    await fixture.whenStable();
    const field: HTMLInputElement | null | undefined = queryByTestId(fixture, 'new-list-name')?.querySelector('input');
    if (field === null || field === undefined) {
      throw new Error('The new list field is missing.');
    }
    field.value = 'Holiday';
    field.dispatchEvent(new Event('input'));
    field.form?.dispatchEvent(new Event('submit'));
    expect(created).toEqual(['Holiday']);
  });
});
