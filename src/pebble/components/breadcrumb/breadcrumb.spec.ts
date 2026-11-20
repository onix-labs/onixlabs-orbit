import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { Breadcrumb } from './breadcrumb';
import type { BreadcrumbItem } from './breadcrumb-item';
import { BreadcrumbHarness } from './testing/breadcrumb-harness';

const path: ReadonlyArray<BreadcrumbItem> = [
  { value: 'mail', label: 'Mail' },
  { value: 'work', label: 'Work' },
  { value: 'invoices', label: 'Invoices' },
];

describe('Breadcrumb', (): void => {
  let fixture: ComponentFixture<Breadcrumb>;
  let harness: BreadcrumbHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Breadcrumb);
    fixture.componentRef.setInput('items', path);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, BreadcrumbHarness);
  });

  it('marks the last step as current and the rest as links', async (): Promise<void> => {
    expect(await harness.getLinkLabels()).toEqual(['Mail', 'Work']);
    expect(await harness.getCurrentLabel()).toBe('Invoices');
  });

  it('emits the step the user goes to', async (): Promise<void> => {
    const seen: Array<string> = [];
    fixture.componentInstance.navigate.subscribe((item: BreadcrumbItem): void => {
      seen.push(item.value);
    });
    await harness.go('Mail');
    expect(seen).toEqual(['mail']);
  });
});
