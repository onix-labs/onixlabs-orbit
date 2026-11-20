import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { ScrollArea } from './scroll-area';

describe('ScrollArea', (): void => {
  let fixture: ComponentFixture<ScrollArea>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(ScrollArea);
    await fixture.whenStable();
  });

  it('can be reached from the keyboard', (): void => {
    expect(hostElement(fixture).tabIndex).toBe(0);
    expect(hostElement(fixture).hasAttribute('role')).toBe(false);
  });

  it('is a named region when labelled', async (): Promise<void> => {
    fixture.componentRef.setInput('label', 'Message');
    await fixture.whenStable();
    expect(hostElement(fixture).getAttribute('role')).toBe('region');
    expect(hostElement(fixture).getAttribute('aria-label')).toBe('Message');
  });
});
