import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Orientation } from '../../core/orientation';
import { Divider } from './divider';

describe('Divider', (): void => {
  let fixture: ComponentFixture<Divider>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Divider);
    await fixture.whenStable();
  });

  it('is a horizontal separator by default', (): void => {
    expect(hostElement(fixture).getAttribute('role')).toBe('separator');
    expect(hostElement(fixture).getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('can be vertical and labelled', async (): Promise<void> => {
    fixture.componentRef.setInput('orientation', Orientation.Vertical);
    fixture.componentRef.setInput('label', 'Older');
    await fixture.whenStable();
    expect(hostElement(fixture).getAttribute('aria-orientation')).toBe('vertical');
    expect(hostElement(fixture).getAttribute('aria-label')).toBe('Older');
  });
});
