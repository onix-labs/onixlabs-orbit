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
});
