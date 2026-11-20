import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { NotebookNameDialog } from './notebook-name-dialog';

describe('NotebookNameDialog', (): void => {
  it('closes with the name typed, trimmed', async (): Promise<void> => {
    const closed: Array<string | undefined> = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: { heading: 'New notebook', name: '', confirmLabel: 'Create' } },
        {
          provide: DialogRef,
          useValue: {
            close: (value?: string): void => {
              closed.push(value);
            },
          },
        },
      ],
    });
    const fixture: ComponentFixture<NotebookNameDialog> = TestBed.createComponent(NotebookNameDialog);
    await fixture.whenStable();
    const input: HTMLInputElement | null = hostElement(fixture).querySelector('input');
    if (input === null) {
      throw new Error('No name field.');
    }
    input.value = '  Work  ';
    input.dispatchEvent(new Event('input'));
    hostElement(fixture).querySelector('form')?.dispatchEvent(new Event('submit'));
    expect(closed).toEqual(['Work']);
  });
});
