import type { DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import type { ImportRemoteData } from '../../models/import-remote-data';
import { TodosStore } from '../../services/todos-store';
import { ImportRemoteDialog } from './import-remote-dialog';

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

describe('ImportRemoteDialog', (): void => {
  let store: TodosStore;
  let ref: DialogRef<boolean, ImportRemoteDialog>;

  beforeEach(async (): Promise<void> => {
    store = new TodosStore(new PreviewOrbitBridge());
    await store.start();
    ref = TestBed.inject(PebbleDialog).open<boolean, ImportRemoteData, ImportRemoteDialog>(ImportRemoteDialog, {
      data: { store },
      label: 'Import a list',
    });
    await settle();
  });

  it('imports a Microsoft To Do list into a new linked list', async (): Promise<void> => {
    const closed: Promise<boolean | undefined> = firstValueFrom(ref.closed);
    const select: HTMLSelectElement | null = inOverlay('import-service').querySelector('select');
    if (select === null) {
      throw new Error('The service choice is missing.');
    }
    select.value = TodoSyncService.MicrosoftTodo;
    select.dispatchEvent(new Event('change'));
    await settle();
    expect(inOverlay('import-remote-list').textContent).toContain('Holiday packing');
    inOverlay('import-confirm').click();
    await expect(closed).resolves.toBe(true);
    const imported: TodoListSummary | undefined = store.lists().at(-1);
    expect(imported).toMatchObject({ name: 'Tasks', link: { service: TodoSyncService.MicrosoftTodo } });
  });
});
