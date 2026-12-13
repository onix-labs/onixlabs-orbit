import type { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { ConfirmDialog } from '../components/confirm-dialog/confirm-dialog';
import { TextField } from '../components/text-field/text-field';
import type { ConfirmOptions } from './confirm-options';
import { PebbleDialog } from './pebble-dialog';

@Component({
  imports: [ReactiveFormsModule, TextField],
  templateUrl: './pebble-dialog.spec.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class NameDialog {
  public readonly name: FormControl<string> = new FormControl<string>('', { nonNullable: true });
}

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

  it('keeps what is typed the moment a dialog opens, before the screen next updates', (): void => {
    const ref: DialogRef<undefined, NameDialog> = TestBed.inject(PebbleDialog).open<undefined, undefined, NameDialog>(
      NameDialog,
    );
    const input: HTMLInputElement | null = document.querySelector('.cdk-dialog-container input');
    if (input === null) {
      throw new Error('No input.');
    }
    input.value = 'Releases';
    input.dispatchEvent(new Event('input'));
    TestBed.tick();
    expect(ref.componentInstance?.name.value).toBe('Releases');
    expect(input.value).toBe('Releases');
  });
});
