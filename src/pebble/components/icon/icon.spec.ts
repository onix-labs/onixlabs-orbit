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

  it('draws the Phosphor glyph for the name', async (): Promise<void> => {
    await fixture.whenStable();
    const glyph: Element | null = hostElement(fixture).querySelector('i');
    expect(glyph?.className).toBe('ph ph-envelope-simple');
  });

  it('draws the two-tone glyph from the duotone font', async (): Promise<void> => {
    fixture.componentRef.setInput('name', 'sidebar-simple');
    fixture.componentRef.setInput('duotone', true);
    await fixture.whenStable();
    const glyph: Element | null = hostElement(fixture).querySelector('i');
    expect([...(glyph?.classList ?? [])].sort()).toEqual(['ph-duotone', 'ph-sidebar-simple']);
  });

  it('draws the filled glyph from the filled font', async (): Promise<void> => {
    fixture.componentRef.setInput('name', 'star');
    fixture.componentRef.setInput('filled', true);
    await fixture.whenStable();
    const glyph: Element | null = hostElement(fixture).querySelector('i');
    // Angular's class binding may reorder the classes; what matters is that both are there.
    expect([...(glyph?.classList ?? [])].sort()).toEqual(['ph-fill', 'ph-star']);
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
