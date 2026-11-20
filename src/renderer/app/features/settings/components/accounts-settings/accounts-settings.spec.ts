import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AccountsSettings } from './accounts-settings';

function type(fixture: ComponentFixture<AccountsSettings>, label: string, value: string): void {
  const input: HTMLInputElement | undefined = Array.from(hostElement(fixture).querySelectorAll('input')).find(
    (candidate: HTMLInputElement): boolean => candidate.labels?.[0]?.textContent.trim() === label,
  );
  if (input === undefined) {
    throw new Error(`No ${label} field.`);
  }
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

describe('AccountsSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<AccountsSettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(AccountsSettings);
    await fixture.whenStable();
  });

  it('lists the pretend account', (): void => {
    expect(queryByTestId(fixture, 'account-pretend')?.textContent).toContain('you@orbit.example');
  });

  it('explains how to register an app when Microsoft is not set up', async (): Promise<void> => {
    queryByTestId(fixture, 'add-microsoft')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'sign-in-failure')?.textContent).toContain('Sign-in setup');
    expect(queryByTestId(fixture, 'sign-in-setup')?.textContent).toContain('http://localhost');
  });

  it('refuses a Microsoft client id of the wrong shape, and saves a right one', async (): Promise<void> => {
    type(fixture, 'Microsoft application (client) ID', 'not-a-guid');
    queryByTestId(fixture, 'save-sign-in-setup')?.click();
    await fixture.whenStable();
    expect(hostElement(fixture).textContent).toContain('A client ID looks like');
    type(fixture, 'Microsoft application (client) ID', '11111111-2222-3333-4444-555555555555');
    queryByTestId(fixture, 'save-sign-in-setup')?.click();
    await fixture.whenStable();
    await expect(bridge.accounts.getSignInSettings()).resolves.toMatchObject({
      microsoftClientId: '11111111-2222-3333-4444-555555555555',
    });
  });

  it('opens the Microsoft registration page in the user’s browser', async (): Promise<void> => {
    Array.from(hostElement(fixture).querySelectorAll('button'))
      .find((button: HTMLButtonElement): boolean => button.textContent.includes('Microsoft Entra'))
      ?.click();
    await fixture.whenStable();
    expect(bridge.openedLinks[0]).toContain('https://entra.microsoft.com/');
  });

  it('connects iCloud through its password dialog', async (): Promise<void> => {
    queryByTestId(fixture, 'add-icloud')?.click();
    await fixture.whenStable();
    const dialog: Element | null = document.querySelector('[data-testid="icloud-dialog"]');
    expect(dialog?.textContent).toContain('app-specific password');
    const inputs: ReadonlyArray<HTMLInputElement> = Array.from(dialog?.querySelectorAll('input') ?? []);
    const [email, password] = inputs;
    if (email === undefined || password === undefined) {
      throw new Error('No iCloud fields.');
    }
    email.value = 'matthew@icloud.com';
    email.dispatchEvent(new Event('input'));
    password.value = 'abcd-efgh-ijkl-mnop';
    password.dispatchEvent(new Event('input'));
    document.querySelector<HTMLButtonElement>('[data-testid="icloud-connect"]')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'account-icloud')?.textContent).toContain('matthew@icloud.com');
  });
});
