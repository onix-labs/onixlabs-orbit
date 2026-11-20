import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { Offcanvas } from './offcanvas';
import { OffcanvasSide } from './offcanvas-side';
import { OffcanvasHarness } from './testing/offcanvas-harness';

describe('Offcanvas', (): void => {
  let fixture: ComponentFixture<Offcanvas>;
  let loader: HarnessLoader;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Offcanvas);
    fixture.componentRef.setInput('heading', 'Event details');
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    await fixture.whenStable();
  });

  afterEach((): void => {
    fixture.destroy();
  });

  it('is closed until opened', async (): Promise<void> => {
    expect(await loader.getHarnessOrNull(OffcanvasHarness)).toBeNull();
  });

  it('opens as a sheet named by its heading', async (): Promise<void> => {
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('side', OffcanvasSide.Start);
    await fixture.whenStable();
    const sheet: OffcanvasHarness = await loader.getHarness(OffcanvasHarness);
    expect(await sheet.getHeading()).toBe('Event details');
    expect(await sheet.getSide()).toBe('start');
    const labelledBy: string | null = await sheet.getLabelledBy();
    expect(document.getElementById(labelledBy ?? '')?.textContent).toBe('Event details');
  });

  it('reports closing from its close button and from Escape', async (): Promise<void> => {
    const seen: Array<boolean> = [];
    fixture.componentInstance.open.subscribe((open: boolean): void => {
      seen.push(open);
    });
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();
    await (await loader.getHarness(OffcanvasHarness)).close();
    expect(seen.at(-1)).toBe(false);
    expect(await loader.getHarnessOrNull(OffcanvasHarness)).toBeNull();

    // As a [(open)] binding would after the sheet reported closing.
    fixture.componentRef.setInput('open', false);
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();
    await (await loader.getHarness(OffcanvasHarness)).pressEscape();
    expect(seen.at(-1)).toBe(false);
  });
});
