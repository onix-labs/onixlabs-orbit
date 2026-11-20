import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Spinner } from './spinner';

describe('Spinner', (): void => {
  let fixture: ComponentFixture<Spinner>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Spinner);
    await fixture.whenStable();
  });

  it('is a status named "Loading" by default', (): void => {
    expect(hostElement(fixture).getAttribute('role')).toBe('status');
    expect(hostElement(fixture).getAttribute('aria-label')).toBe('Loading');
  });

  it('is named by its label', async (): Promise<void> => {
    fixture.componentRef.setInput('label', 'Loading mail');
    await fixture.whenStable();
    expect(hostElement(fixture).getAttribute('aria-label')).toBe('Loading mail');
  });
});
