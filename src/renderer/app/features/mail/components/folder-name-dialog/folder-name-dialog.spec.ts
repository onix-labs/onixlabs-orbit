import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { FolderNameDialog } from './folder-name-dialog';

describe('FolderNameDialog', (): void => {
  let fixture: ComponentFixture<FolderNameDialog>;
  const close: ReturnType<typeof vi.fn> = vi.fn();

  beforeEach(async (): Promise<void> => {
    close.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: { heading: 'New folder', name: '', confirmLabel: 'Make' } },
        { provide: DialogRef, useValue: { close } },
      ],
    });
    fixture = TestBed.createComponent(FolderNameDialog);
    await fixture.whenStable();
  });

  async function submit(name: string): Promise<void> {
    const field: HTMLInputElement | null = hostElement(fixture).querySelector('input');
    if (field === null) {
      throw new Error('No name box.');
    }
    field.value = name;
    field.dispatchEvent(new Event('input'));
    hostElement(fixture)
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('closes with the name, trimmed', async (): Promise<void> => {
    await submit('  Receipts  ');
    expect(close).toHaveBeenCalledWith('Receipts');
  });

  it('explains a name the services would refuse, and sends nothing', async (): Promise<void> => {
    await submit('a/b');
    expect(close).not.toHaveBeenCalled();
    expect(hostElement(fixture).textContent).toContain('without a /');
  });
});
