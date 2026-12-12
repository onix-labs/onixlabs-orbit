import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { UsagePage } from './usage-page';

describe('UsagePage', (): void => {
  it('marks estimated costs as estimates', async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    const fixture: ComponentFixture<UsagePage> = TestBed.createComponent(UsagePage);
    await fixture.whenStable();
    await fixture.whenStable();
    const table: string = queryByTestId(fixture, 'usage-table')?.textContent ?? '';
    expect(table).toContain('claude-opus-5-5');
    expect(table).toContain('≈ $0.0856 (estimate)');
    expect(table).toContain('$0.00');
    expect(queryByTestId(fixture, 'total-cost')?.textContent).toContain('estimate');
  });

  it('sets the background budget, pausing agents when today’s spend is past it', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    const fixture: ComponentFixture<UsagePage> = TestBed.createComponent(UsagePage);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'budget-spend')?.textContent).toContain('Background work today: ≈ $0.09 of $1.00');
    const daily: HTMLInputElement | null | undefined = queryByTestId(fixture, 'budget-daily')?.querySelector('input');
    if (daily === null || daily === undefined) {
      throw new Error('No daily limit.');
    }

    daily.value = '0.05';
    daily.dispatchEvent(new Event('input'));
    queryByTestId(fixture, 'save-budget')?.click();
    await fixture.whenStable();
    await fixture.whenStable();

    await expect(bridge.ai.getBackgroundBudget()).resolves.toMatchObject({ budget: { daily: 0.05 }, isPaused: true });
    expect(queryByTestId(fixture, 'budget-paused')).toBeDefined();
  });

  it('refuses a limit that is not a number above zero', async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    const fixture: ComponentFixture<UsagePage> = TestBed.createComponent(UsagePage);
    await fixture.whenStable();
    await fixture.whenStable();
    const monthly: HTMLInputElement | null | undefined = queryByTestId(fixture, 'budget-monthly')?.querySelector(
      'input',
    );
    if (monthly === null || monthly === undefined) {
      throw new Error('No monthly limit.');
    }

    monthly.value = '-3';
    monthly.dispatchEvent(new Event('input'));
    queryByTestId(fixture, 'save-budget')?.click();
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'budget-error')?.textContent).toContain('above zero');
  });
});
