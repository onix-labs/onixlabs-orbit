import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { DialogShell } from './dialog-shell';

describe('DialogShell', (): void => {
  let fixture: ComponentFixture<DialogShell>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(DialogShell);
    fixture.componentRef.setInput('heading', 'Add account');
    await fixture.whenStable();
  });

  it('is named by its heading', (): void => {
    const section: Element | null = hostElement(fixture).querySelector('section');
    const heading: Element | null = hostElement(fixture).querySelector('h2');
    expect(heading?.textContent).toBe('Add account');
    expect(section?.getAttribute('aria-labelledby')).toBe(heading?.id);
  });

  it('asks to close when shown outside a dialog', async (): Promise<void> => {
    let requested: number = 0;
    fixture.componentInstance.closeRequested.subscribe((): void => {
      requested += 1;
    });
    hostElement(fixture).querySelector<HTMLButtonElement>('.dialog__close')?.click();
    await fixture.whenStable();
    expect(requested).toBe(1);
  });

  it('can hide its close button', async (): Promise<void> => {
    fixture.componentRef.setInput('hideClose', true);
    await fixture.whenStable();
    expect(hostElement(fixture).querySelector('.dialog__close')).toBeNull();
  });
});
