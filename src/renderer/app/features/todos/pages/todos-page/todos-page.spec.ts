import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Todo } from '@shared/todos/todo';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { TodosStore } from '../../services/todos-store';
import { TodosPage } from './todos-page';

async function settle(fixture: ComponentFixture<TodosPage>): Promise<void> {
  for (let index: number = 0; index < 5; index++) {
    await fixture.whenStable();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}

function press(key: string, init: KeyboardEventInit = {}): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
}

describe('TodosPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<TodosPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }, TodosStore],
    });
    fixture = TestBed.createComponent(TodosPage);
    await settle(fixture);
  });

  it('opens on Today with the lists in the sidebar', (): void => {
    expect(queryByTestId(fixture, 'todo-heading')?.textContent).toBe('Today');
    expect(queryByTestId(fixture, 'list-Shopping')).toBeDefined();
    expect(queryByTestId(fixture, 'todo-Call the dentist')).toBeDefined();
    expect(queryByTestId(fixture, 'no-todo-open')).toBeDefined();
  });

  it('shows a list when it is chosen, and the to-do opened in the detail pane', async (): Promise<void> => {
    queryByTestId(fixture, 'list-Work')?.click();
    await settle(fixture);
    expect(queryByTestId(fixture, 'todo-heading')?.textContent).toBe('Work');
    queryByTestId(fixture, 'open-Book the team lunch')?.click();
    await settle(fixture);
    expect(queryByTestId(fixture, 'todo-detail')).toBeDefined();
    press('Escape');
    await settle(fixture);
    expect(queryByTestId(fixture, 'todo-detail')).toBeUndefined();
  });

  it('completes a to-do from its tick box', async (): Promise<void> => {
    queryByTestId(fixture, 'complete-Call the dentist')?.querySelector('input')?.click();
    await settle(fixture);
    expect(queryByTestId(fixture, 'todo-Call the dentist')).toBeUndefined();
    const done: ReadonlyArray<Todo> = await bridge.todos.listTodos({ search: 'dentist' });
    expect(done[0]?.completedAt).toBeDefined();
  });

  it('moves through the list and completes with the keyboard', async (): Promise<void> => {
    press('j');
    await settle(fixture);
    expect(queryByTestId(fixture, 'todo-detail')).toBeDefined();
    press(' ');
    await settle(fixture);
    expect((await bridge.todos.getOverview()).counts.completed).toBe(2);
  });

  it('puts the cursor in quick add on N', async (): Promise<void> => {
    press('n');
    await settle(fixture);
    expect(document.activeElement?.closest('[data-testid="quick-add"]')).not.toBeNull();
  });
});
