import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { SignInWindowPage } from './sign-in-window-page';

describe('SignInWindowPage', (): void => {
  it('shows the sign-in page’s origin, read only', async (): Promise<void> => {
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }] });
    const fixture: ComponentFixture<SignInWindowPage> = TestBed.createComponent(SignInWindowPage);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'sign-in-origin')?.textContent).toBe('https://accounts.example.com');
    expect(queryByTestId(fixture, 'sign-in-strip')?.querySelector('input')).toBeNull();
  });
});
