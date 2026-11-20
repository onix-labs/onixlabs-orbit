import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { MenuHeader } from './menu-header';

describe('MenuHeader', (): void => {
  it('is presentational, so it does not count as a menu item', async (): Promise<void> => {
    const fixture: ComponentFixture<MenuHeader> = TestBed.createComponent(MenuHeader);
    await fixture.whenStable();
    expect(hostElement(fixture).getAttribute('role')).toBe('presentation');
  });
});
