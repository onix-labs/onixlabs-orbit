import type { DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import type { ListSettingsData } from '../../models/list-settings-data';
import { TodosStore } from '../../services/todos-store';
import { ListSettingsDialog } from './list-settings-dialog';

async function settle(): Promise<void> {
  for (let index: number = 0; index < 10; index++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}

function inOverlay(testId: string): HTMLElement {
  const element: Element | null = document.querySelector(`.cdk-overlay-container [data-testid="${testId}"]`);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`${testId} is not showing.`);
  }
  return element;
}

describe('ListSettingsDialog', (): void => {
  let store: TodosStore;
  let ref: DialogRef<boolean, ListSettingsDialog>;

  async function open(name: string): Promise<void> {
    const list: TodoListSummary | undefined = store
      .lists()
      .find((item: TodoListSummary): boolean => item.name === name);
    if (list === undefined) {
      throw new Error(`${name} is missing.`);
    }
    ref = TestBed.inject(PebbleDialog).open<boolean, ListSettingsData, ListSettingsDialog>(ListSettingsDialog, {
      data: { list, store },
      label: 'List settings',
    });
    await settle();
  }

  beforeEach(async (): Promise<void> => {
    store = new TodosStore(new PreviewOrbitBridge());
    await store.start();
  });

  it('links an unlinked list to the service chosen', async (): Promise<void> => {
    await open('Work');
    const select: HTMLSelectElement | null = inOverlay('link-service').querySelector('select');
    if (select === null) {
      throw new Error('The service choice is missing.');
    }
    select.value = TodoSyncService.AppleReminders;
    select.dispatchEvent(new Event('change'));
    await settle();
    expect(inOverlay('service-note').textContent).toContain('Experimental');
    expect(inOverlay('service-limits').textContent).toContain('Repeats, steps, tags');
    inOverlay('link-list').click();
    await settle();
    expect(store.lists().find((list: TodoListSummary): boolean => list.name === 'Work')?.link?.service).toBe(
      TodoSyncService.AppleReminders,
    );
    expect(inOverlay('link-status').textContent).toContain('Apple Reminders');
    ref.close();
  });

  it('shows a linked list’s service, and only offers others to move to', async (): Promise<void> => {
    await open('Shopping');
    expect(inOverlay('link-status').textContent).toContain('Microsoft To Do');
    expect(inOverlay('link-status').textContent).toContain('Last synced');
    expect(inOverlay('link-waiting').textContent).toContain('Nothing is waiting');
    expect(inOverlay('link-limits').textContent).toContain('Important star is Orbit’s high priority');
    const options: ReadonlyArray<string> = [...inOverlay('link-service').querySelectorAll('option')].map(
      (option: HTMLOptionElement): string => option.textContent.trim(),
    );
    expect(options).toEqual(['Choose a service', 'Apple Reminders (experimental)']);
    ref.close();
  });
});
