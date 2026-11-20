import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { MenuDivider } from './menu-divider';

describe('MenuDivider', (): void => {
  it('is a separator', async (): Promise<void> => {
    const fixture: ComponentFixture<MenuDivider> = TestBed.createComponent(MenuDivider);
    await fixture.whenStable();
    expect(hostElement(fixture).getAttribute('role')).toBe('separator');
  });
});
