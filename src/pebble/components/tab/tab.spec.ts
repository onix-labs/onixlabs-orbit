import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Tab } from './tab';

describe('Tab', (): void => {
  let fixture: ComponentFixture<Tab>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Tab);
    fixture.componentRef.setInput('value', 'general');
    fixture.componentRef.setInput('label', 'General');
    await fixture.whenStable();
  });

  it('is a tab panel named by its tab, hidden until selected', (): void => {
    const element: HTMLElement = hostElement(fixture);
    expect(element.getAttribute('role')).toBe('tabpanel');
    expect(element.getAttribute('aria-labelledby')).toBe(fixture.componentInstance.tabId);
    expect(element.hidden).toBe(true);
  });

  it('shows when its tabs select it', async (): Promise<void> => {
    fixture.componentInstance.setActive(true);
    await fixture.whenStable();
    expect(hostElement(fixture).hidden).toBe(false);
  });
});
