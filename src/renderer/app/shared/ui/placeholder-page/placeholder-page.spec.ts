import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../testing/host-element';

import { PlaceholderPage } from './placeholder-page';

describe('PlaceholderPage', (): void => {
  it('names the part and the epic it is planned in', async (): Promise<void> => {
    const fixture: ComponentFixture<PlaceholderPage> = TestBed.createComponent(PlaceholderPage);
    fixture.componentRef.setInput('heading', 'Mail');
    fixture.componentRef.setInput('icon', 'mail');
    fixture.componentRef.setInput('epic', 'Epic 6');
    await fixture.whenStable();
    const element: HTMLElement = hostElement(fixture);
    expect(element.textContent).toContain('Mail is planned in Epic 6');
  });
});
