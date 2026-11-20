import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { TooltipBubble } from './tooltip-bubble';

describe('TooltipBubble', (): void => {
  it('shows its text, hidden from screen readers', async (): Promise<void> => {
    const fixture: ComponentFixture<TooltipBubble> = TestBed.createComponent(TooltipBubble);
    fixture.componentRef.setInput('text', 'Archive');
    await fixture.whenStable();
    expect(hostElement(fixture).textContent.trim()).toBe('Archive');
    expect(hostElement(fixture).getAttribute('aria-hidden')).toBe('true');
  });
});
