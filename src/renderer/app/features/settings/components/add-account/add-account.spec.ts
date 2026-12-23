import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AccountProvider } from '@shared/accounts/account-provider';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AccountSignIn } from '../../services/account-sign-in';
import { AddAccount } from './add-account';

describe('AddAccount', (): void => {
  let fixture: ComponentFixture<AddAccount>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [AccountSignIn, { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    fixture = TestBed.createComponent(AddAccount);
    await fixture.whenStable();
  });

  it('offers every kind of account but those left out', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'add-google')).toBeDefined();
    fixture.componentRef.setInput('hidden', [AccountProvider.Google, AccountProvider.Pretend]);
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'add-google')).toBeUndefined();
    expect(queryByTestId(fixture, 'add-pretend')).toBeUndefined();
    expect(queryByTestId(fixture, 'add-icloud')).toBeDefined();
  });

  it('says why an account was not connected, and where the steps are', async (): Promise<void> => {
    queryByTestId(fixture, 'add-microsoft')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'sign-in-failure')?.textContent).toContain('Settings › Accounts');
  });
});
