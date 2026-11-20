import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { CloseButton } from './close-button';

describe('CloseButton', (): void => {
  let fixture: ComponentFixture<CloseButton>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(CloseButton);
    await fixture.whenStable();
  });

  it('is named "Close" by default', (): void => {
    expect(hostElement(fixture).getAttribute('aria-label')).toBe('Close');
  });

  it('is named by its label', async (): Promise<void> => {
    fixture.componentRef.setInput('label', 'Remove tag');
    await fixture.whenStable();
    expect(hostElement(fixture).getAttribute('aria-label')).toBe('Remove tag');
  });
});
