import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { ListItem } from './list-item';
import { ListItemHarness } from './testing/list-item-harness';

describe('ListItem', (): void => {
  let fixture: ComponentFixture<ListItem>;
  let harness: ListItemHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(ListItem);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, ListItemHarness);
  });

  it('is a plain list item unless interactive', (): void => {
    expect(hostElement(fixture).getAttribute('role')).toBe('listitem');
    expect(hostElement(fixture).querySelector('button')).toBeNull();
  });

  it('is a button that emits activated when interactive', async (): Promise<void> => {
    let activated: number = 0;
    fixture.componentInstance.activated.subscribe((): void => {
      activated += 1;
    });
    fixture.componentRef.setInput('interactive', true);
    await harness.click();
    expect(activated).toBe(1);
  });

  it('marks the selected row as current', async (): Promise<void> => {
    fixture.componentRef.setInput('interactive', true);
    fixture.componentRef.setInput('selected', true);
    expect(await harness.isSelected()).toBe(true);
    expect(hostElement(fixture).querySelector('button')?.getAttribute('aria-current')).toBe('true');
  });
});
