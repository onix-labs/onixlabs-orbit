import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { CloseButton } from './close-button';

describe('CloseButton', (): void => {
  it('draws a decorative cross, leaving the button to be named', async (): Promise<void> => {
    const fixture: ComponentFixture<CloseButton> = TestBed.createComponent(CloseButton);
    await fixture.whenStable();
    const icon: Element | null = hostElement(fixture).querySelector('pebble-icon');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.querySelector('.ph-x')).not.toBeNull();
  });
});
