import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { QuickAdd } from './quick-add';

describe('QuickAdd', (): void => {
  let fixture: ComponentFixture<QuickAdd>;
  let field: HTMLInputElement;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(QuickAdd);
    await fixture.whenStable();
    const found: HTMLInputElement | null = hostElement(fixture).querySelector('input');
    if (found === null) {
      throw new Error('No field.');
    }
    field = found;
  });

  it('adds what was typed on Return, and empties the field', async (): Promise<void> => {
    const added: Array<string> = [];
    fixture.componentInstance.added.subscribe((text: string): void => {
      added.push(text);
    });
    field.value = '  Lunch with Sam Friday 1pm ';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();

    expect(added).toEqual(['Lunch with Sam Friday 1pm']);
    expect(field.value).toBe('');
  });

  it('adds nothing for an empty line', (): void => {
    const added: Array<string> = [];
    fixture.componentInstance.added.subscribe((text: string): void => {
      added.push(text);
    });
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(added).toEqual([]);
  });
});
