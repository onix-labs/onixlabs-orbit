import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';
import { queryInputByTestId } from '../../../testing/query-input-by-test-id';

import { SegmentedControl } from './segmented-control';
import type { SegmentedOption } from './segmented-option';

const options: ReadonlyArray<SegmentedOption> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

describe('SegmentedControl', (): void => {
  let fixture: ComponentFixture<SegmentedControl>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(SegmentedControl);
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('label', 'Colour scheme');
    fixture.componentRef.setInput('value', 'light');
    await fixture.whenStable();
  });

  it('is a labelled radio group', (): void => {
    const group: Element | null = hostElement(fixture).querySelector('[role="radiogroup"]');
    expect(group?.getAttribute('aria-label')).toBe('Colour scheme');
  });

  it('checks the current value', (): void => {
    const light: HTMLInputElement | undefined = queryInputByTestId(fixture, 'segment-light');
    expect(light?.checked).toBe(true);
  });

  it('emits the value the user chooses', async (): Promise<void> => {
    const seen: Array<string> = [];
    fixture.componentInstance.value.subscribe((value: string): void => {
      seen.push(value);
    });
    const dark: HTMLInputElement | undefined = queryInputByTestId(fixture, 'segment-dark');
    dark?.click();
    await fixture.whenStable();
    expect(seen).toEqual(['dark']);
  });
});
