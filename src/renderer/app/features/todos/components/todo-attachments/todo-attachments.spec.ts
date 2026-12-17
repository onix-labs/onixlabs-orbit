import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { ConfirmOptions } from '@pebble/services/confirm-options';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { noteLimits } from '@shared/notes/note-limits';
import type { Todo } from '@shared/todos/todo';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { hostElement } from '../../../../../../testing/host-element';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { TodoAttachments } from './todo-attachments';

class AnsweringConfirm {
  public readonly asked: Array<ConfirmOptions> = [];
  public answer: boolean = true;

  public async ask(options: ConfirmOptions): Promise<boolean> {
    this.asked.push(options);
    return Promise.resolve(this.answer);
  }
}

describe('TodoAttachments', (): void => {
  let bridge: PreviewOrbitBridge;
  let confirm: AnsweringConfirm;
  let fixture: ComponentFixture<TodoAttachments>;
  let todo: Todo;

  function names(): ReadonlyArray<string> {
    return Array.from(hostElement(fixture).querySelectorAll('[data-testid="todo-attachment-open"]')).map(
      (button: Element): string => button.textContent.trim(),
    );
  }

  function click(testId: string, index: number = 0): void {
    const button: HTMLButtonElement | undefined = Array.from(
      hostElement(fixture).querySelectorAll<HTMLButtonElement>(`[data-testid="${testId}"]`),
    )[index];
    if (button === undefined) {
      throw new Error(`No ${testId} button.`);
    }
    button.click();
  }

  async function settle(): Promise<void> {
    await flushAsync();
    await fixture.whenStable();
  }

  function drop(files: ReadonlyArray<File>): void {
    const event: Event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { files, items: [] } });
    hostElement(fixture).dispatchEvent(event);
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    confirm = new AnsweringConfirm();
    const lists: ReadonlyArray<TodoListSummary> = (await bridge.todos.getOverview()).lists;
    const listId: TodoListSummary['id'] | undefined = lists[0]?.id;
    if (listId === undefined) {
      throw new Error('The preview has no list.');
    }
    todo = await bridge.todos.createTodo({ listId, todo: { title: 'Pay the builder' } });
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        { provide: PebbleConfirm, useValue: confirm },
      ],
    });
    fixture = TestBed.createComponent(TodoAttachments);
    fixture.componentRef.setInput('todoId', todo.id);
    await settle();
  });

  it('attaches the files chosen in the file chooser and lists them with their sizes', async (): Promise<void> => {
    bridge.todos.toChoose = [{ fileName: 'Quote.pdf', bytes: new TextEncoder().encode('%PDF-1.7') }];

    click('todo-attach');
    await settle();

    expect(names()).toEqual(['Quote.pdf']);
    expect(hostElement(fixture).textContent).toContain('8 bytes');
  });

  it('attaches dropped files, leaving out one larger than the limit', async (): Promise<void> => {
    drop([new File(['hello'], 'notes.txt'), new File([new Uint8Array(noteLimits.attachmentBytes + 1)], 'huge.zip')]);
    await settle();

    expect(names()).toEqual(['notes.txt']);
  });

  it('opens a file, asking first for a program', async (): Promise<void> => {
    drop([new File(['%PDF'], 'Plan.pdf'), new File(['MZ'], 'setup.exe')]);
    await settle();

    click('todo-attachment-open', 0);
    await settle();
    confirm.answer = false;
    click('todo-attachment-open', 1);
    await settle();

    expect(confirm.asked).toHaveLength(1);
    expect(confirm.asked[0]?.heading).toBe('Open “setup.exe”?');
    expect(bridge.todos.openedAttachments).toHaveLength(1);
  });

  it('saves a copy elsewhere and takes a file off', async (): Promise<void> => {
    drop([new File(['a'], 'a.txt'), new File(['b'], 'b.txt')]);
    await settle();

    click('todo-attachment-save', 1);
    click('todo-attachment-remove', 0);
    await settle();

    expect(bridge.todos.savedAttachments).toHaveLength(1);
    expect(names()).toEqual(['b.txt']);
  });

  it('shows the files of the to-do it is given', async (): Promise<void> => {
    drop([new File(['a'], 'a.txt')]);
    await settle();
    const other: Todo = await bridge.todos.createTodo({ listId: todo.listId, todo: { title: 'Other' } });

    fixture.componentRef.setInput('todoId', other.id);
    await settle();

    expect(names()).toEqual([]);
  });
});
