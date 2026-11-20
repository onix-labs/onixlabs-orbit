import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';

import { BrowserPage } from './browser-page';

describe('BrowserPage', (): void => {
  it('renders', async (): Promise<void> => {
    const fixture: ComponentFixture<BrowserPage> = TestBed.createComponent(BrowserPage);
    await fixture.whenStable();
    const element: HTMLElement = hostElement(fixture);
    expect(element.querySelector('[data-testid="browser"]')).not.toBeNull();
  });
});
