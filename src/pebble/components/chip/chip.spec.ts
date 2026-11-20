import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { Chip } from './chip';
import { ChipHarness } from './testing/chip-harness';

describe('Chip', (): void => {
  let fixture: ComponentFixture<Chip>;
  let harness: ChipHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Chip);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, ChipHarness);
  });

  it('is not removable by default', async (): Promise<void> => {
    expect(await harness.isRemovable()).toBe(false);
  });

  it('emits removed from its remove button and from the keyboard', async (): Promise<void> => {
    let removed: number = 0;
    fixture.componentInstance.removed.subscribe((): void => {
      removed += 1;
    });
    fixture.componentRef.setInput('removable', true);
    await harness.remove();
    await harness.removeWithKeyboard();
    expect(removed).toBe(2);
  });

  it('toggles when selectable', async (): Promise<void> => {
    const seen: Array<boolean> = [];
    fixture.componentInstance.selected.subscribe((value: boolean): void => {
      seen.push(value);
    });
    fixture.componentRef.setInput('selectable', true);
    await harness.toggle();
    expect(await harness.isSelected()).toBe(true);
    expect(seen).toEqual([true]);
  });
});
