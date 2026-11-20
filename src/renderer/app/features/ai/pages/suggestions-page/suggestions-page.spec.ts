import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SuggestionsPage } from './suggestions-page';

describe('SuggestionsPage', (): void => {
  it('accepts a suggestion, which then leaves the open list', async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    const fixture: ComponentFixture<SuggestionsPage> = TestBed.createComponent(SuggestionsPage);
    await fixture.whenStable();
    expect(hostElement(fixture).textContent).toContain('Add this to your calendar?');
    queryByTestId(fixture, 'accept')?.click();
    await fixture.whenStable();
    await fixture.whenStable();
    expect(hostElement(fixture).textContent).toContain('Nothing to suggest');
  });
});
