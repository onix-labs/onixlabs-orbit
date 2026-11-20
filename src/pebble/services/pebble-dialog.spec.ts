import type { DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { ConfirmDialog } from '../components/confirm-dialog/confirm-dialog';
import type { ConfirmOptions } from './confirm-options';
import { PebbleDialog } from './pebble-dialog';

describe('PebbleDialog', (): void => {
  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  it('opens a component in a Pebble pane over a dimmed backdrop', (): void => {
    TestBed.inject(PebbleDialog).open<boolean, ConfirmOptions, ConfirmDialog>(ConfirmDialog, {
      data: { heading: 'Hello', message: 'World' },
      label: 'Hello',
    });
    TestBed.tick();
    expect(document.querySelector('.cdk-overlay-pane.pebble-dialog-pane')).not.toBeNull();
    expect(document.querySelector('.cdk-overlay-backdrop.pebble-overlay-backdrop')).not.toBeNull();
    expect(document.querySelector('.cdk-dialog-container')?.getAttribute('role')).toBe('dialog');
  });

  it('reports the result the dialog closes with', async (): Promise<void> => {
    const ref: DialogRef<boolean, ConfirmDialog> = TestBed.inject(PebbleDialog).open<
      boolean,
      ConfirmOptions,
      ConfirmDialog
    >(ConfirmDialog, { data: { heading: 'Hello', message: 'World' } });
    const result: Promise<boolean | undefined> = firstValueFrom(ref.closed);
    ref.close(true);
    await expect(result).resolves.toBe(true);
  });
});
