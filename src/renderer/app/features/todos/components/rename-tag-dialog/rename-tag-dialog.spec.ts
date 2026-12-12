import type { DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import type { RenameTagData } from '../../models/rename-tag-data';
import { TodosStore } from '../../services/todos-store';
import { RenameTagDialog } from './rename-tag-dialog';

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

function nameField(): HTMLInputElement {
  const input: HTMLInputElement | null = inOverlay('tag-name').querySelector('input');
  if (input === null) {
    throw new Error('The name field is missing.');
  }
  return input;
}

describe('RenameTagDialog', (): void => {
  let store: TodosStore;
  let ref: DialogRef<boolean, RenameTagDialog>;

  beforeEach(async (): Promise<void> => {
    store = new TodosStore(new PreviewOrbitBridge());
    await store.start();
    ref = TestBed.inject(PebbleDialog).open<boolean, RenameTagData, RenameTagDialog>(RenameTagDialog, {
      data: { tag: 'health', store },
      label: 'Rename tag',
    });
    await settle();
  });

  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  it('renames the tag everywhere and closes', async (): Promise<void> => {
    const closed: Promise<boolean | undefined> = firstValueFrom(ref.closed);
    nameField().value = '#wellbeing';
    nameField().dispatchEvent(new Event('input'));

    inOverlay('tag-rename-confirm').click();

    await expect(closed).resolves.toBe(true);
    expect(store.tags()).toContain('wellbeing');
    expect(store.tags()).not.toContain('health');
  });

  it('refuses a name a tag cannot have', async (): Promise<void> => {
    nameField().value = 'two words';
    nameField().dispatchEvent(new Event('input'));

    inOverlay('tag-rename-confirm').click();
    await settle();

    expect(document.querySelector('.cdk-overlay-container pebble-notice')?.textContent).toContain('one word');
    expect(store.tags()).toContain('health');
  });
});
