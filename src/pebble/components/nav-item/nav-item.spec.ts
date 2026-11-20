import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { NavItem } from './nav-item';
import { NavItemHarness } from './testing/nav-item-harness';

describe('NavItem', (): void => {
  let fixture: ComponentFixture<NavItem>;
  let harness: NavItemHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(NavItem);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, NavItemHarness);
  });

  it('is not current until active', async (): Promise<void> => {
    expect(await harness.isActive()).toBe(false);
    fixture.componentRef.setInput('active', true);
    expect(await harness.isActive()).toBe(true);
  });

  it('shows its count when it has one', async (): Promise<void> => {
    expect(await harness.getCount()).toBeUndefined();
    fixture.componentRef.setInput('count', 12);
    expect(await harness.getCount()).toBe('12');
  });
});
