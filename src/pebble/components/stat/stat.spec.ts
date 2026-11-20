import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Stat } from './stat';

describe('Stat', (): void => {
  let fixture: ComponentFixture<Stat>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Stat);
    fixture.componentRef.setInput('label', 'Unread');
    fixture.componentRef.setInput('value', '12');
    await fixture.whenStable();
  });

  it('pairs its label with its value', (): void => {
    expect(hostElement(fixture).querySelector('dt')?.textContent).toBe('Unread');
    expect(hostElement(fixture).querySelector('.stat__value')?.textContent).toBe('12');
    expect(hostElement(fixture).querySelector('.stat__caption')).toBeNull();
  });

  it('shows its caption when it has one', async (): Promise<void> => {
    fixture.componentRef.setInput('caption', '3 today');
    await fixture.whenStable();
    expect(hostElement(fixture).querySelector('.stat__caption')?.textContent).toBe('3 today');
  });
});
