import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Icon } from './icon';

describe('Icon', (): void => {
  let fixture: ComponentFixture<Icon>;

  beforeEach((): void => {
    fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', 'mail');
  });

  it('draws the named Tabler glyph', async (): Promise<void> => {
    await fixture.whenStable();
    const glyph: Element | null = hostElement(fixture).querySelector('i');
    expect(glyph?.className).toBe('ti ti-mail');
  });

  it('asks for the filled glyph through ti-filled, keeping the icon name', async (): Promise<void> => {
    fixture.componentRef.setInput('name', 'star');
    fixture.componentRef.setInput('filled', true);
    await fixture.whenStable();
    const glyph: Element | null = hostElement(fixture).querySelector('i');
    // Angular's class binding may reorder the classes; what matters is that all three are there.
    expect([...(glyph?.classList ?? [])].sort()).toEqual(['ti', 'ti-filled', 'ti-star']);
  });

  it('is hidden from screen readers when it has no label', async (): Promise<void> => {
    await fixture.whenStable();
    const element: HTMLElement = hostElement(fixture);
    expect(element.getAttribute('aria-hidden')).toBe('true');
  });

  it('is announced by its label when it has one', async (): Promise<void> => {
    fixture.componentRef.setInput('label', 'Unread mail');
    await fixture.whenStable();
    const element: HTMLElement = hostElement(fixture);
    expect(element.getAttribute('role')).toBe('img');
    expect(element.getAttribute('aria-label')).toBe('Unread mail');
  });
});
