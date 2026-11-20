import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { Range } from './range';
import { RangeHarness } from './testing/range-harness';

describe('Range', (): void => {
  let fixture: ComponentFixture<Range>;
  let harness: RangeHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Range);
    fixture.componentRef.setInput('label', 'Zoom');
    fixture.componentRef.setInput('min', 50);
    fixture.componentRef.setInput('max', 150);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, RangeHarness);
  });

  it('is labelled', async (): Promise<void> => {
    expect(await harness.getLabel()).toBe('Zoom');
  });

  it('tells the form the number the user slides to', async (): Promise<void> => {
    const changes: Array<number> = [];
    fixture.componentInstance.registerOnChange((value: number): void => {
      changes.push(value);
    });
    await harness.setValue(120);
    expect(changes).toEqual([120]);
  });

  it('fills the track up to the value', async (): Promise<void> => {
    fixture.componentInstance.writeValue(100);
    expect(await harness.getValue()).toBe(100);
    expect(await harness.getFilledPercent()).toBe('50%');
  });

  it('shows the value in words when asked to', async (): Promise<void> => {
    fixture.componentRef.setInput('showValue', true);
    fixture.componentRef.setInput('valueText', '100%');
    expect(await harness.getShownValue()).toBe('100%');
  });
});
