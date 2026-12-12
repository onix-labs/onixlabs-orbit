import type { DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import type { NameDialogData } from '../../models/name-dialog-data';
import { NameDialog } from './name-dialog';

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

async function open(name: string): Promise<DialogRef<string, NameDialog>> {
  const ref: DialogRef<string, NameDialog> = TestBed.inject(PebbleDialog).open<string, NameDialogData, NameDialog>(
    NameDialog,
    { data: { heading: 'New section', label: 'Name', name, confirmLabel: 'Add' }, label: 'New section' },
  );
  await settle();
  return ref;
}

describe('NameDialog', (): void => {
  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  it('closes with the name typed, trimmed', async (): Promise<void> => {
    const ref: DialogRef<string, NameDialog> = await open('');
    const closed: Promise<string | undefined> = firstValueFrom(ref.closed);
    const field: HTMLInputElement | null = inOverlay('name-dialog-field').querySelector('input');
    if (field === null) {
      throw new Error('The field is missing.');
    }
    field.value = '  Errands ';
    field.dispatchEvent(new Event('input'));

    inOverlay('name-dialog-confirm').click();

    await expect(closed).resolves.toBe('Errands');
  });

  it('closes with nothing when the name is left empty', async (): Promise<void> => {
    const ref: DialogRef<string, NameDialog> = await open('   ');
    const closed: Promise<string | undefined> = firstValueFrom(ref.closed);

    inOverlay('name-dialog-confirm').click();

    await expect(closed).resolves.toBeUndefined();
  });
});
