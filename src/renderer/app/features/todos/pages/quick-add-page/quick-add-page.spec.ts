import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Todo } from '@shared/todos/todo';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { QuickAddPage } from './quick-add-page';

function quickAddInput(fixture: ComponentFixture<QuickAddPage>): HTMLInputElement {
  const input: HTMLInputElement | null | undefined = queryByTestId(fixture, 'quick-add')?.querySelector('input');
  if (input === null || input === undefined) {
    throw new Error('Quick add is missing.');
  }
  return input;
}

describe('QuickAddPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<QuickAddPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(QuickAddPage);
    await fixture.whenStable();
  });

  it('adds the line to the list it names, and closes', async (): Promise<void> => {
    const work: TodoListSummary | undefined = (await bridge.todos.getOverview()).lists.find(
      (list: TodoListSummary): boolean => list.name === 'Work',
    );
    const input: HTMLInputElement = quickAddInput(fixture);
    input.value = 'Send the slides tomorrow /work';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'quick-add-preview')?.textContent).toContain('In Work');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    await vi.waitFor((): void => {
      expect(bridge.todos.quickAddShown).toEqual([false]);
    });
    const added: ReadonlyArray<Todo> = await bridge.todos.listTodos({ listId: work?.id, search: 'slides' });
    expect(added.map((todo: Todo): string => todo.title)).toEqual(['Send the slides']);
  });

  it('closes on Esc without adding anything', async (): Promise<void> => {
    hostElement(fixture).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(bridge.todos.quickAddShown).toEqual([false]);
  });
});
