import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { PasswordSettings } from './password-settings';

const adaId: string = '6f1d1c0e-3c55-4c55-9a43-2f2a6f9c2b10';
const bobId: string = '0b8e6f9a-1d2c-4e3f-8a9b-7c6d5e4f3a21';

describe('PasswordSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<PasswordSettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.savedLogins = [
      { id: adaId, origin: 'https://shop.example', username: 'ada' },
      { id: bobId, origin: 'https://news.example', username: 'bob' },
    ];
    bridge.browser.savedPasswords.set(adaId, 'secret');
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(PasswordSettings);
    await settle();
  });

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  function row(id: string): HTMLElement | undefined {
    return queryByTestId(fixture, id);
  }

  it('lists the sign-ins with their passwords hidden, and shows one when asked', async (): Promise<void> => {
    const ada: HTMLElement | undefined = row('login-shop.example-ada');
    expect(ada?.textContent).toContain('••••••••');
    expect(ada?.textContent).not.toContain('secret');
    ada?.querySelector<HTMLButtonElement>('[data-testid="login-show"]')?.click();
    await settle();
    expect(row('login-shop.example-ada')?.textContent).toContain('secret');
  });

  it('says why a password can’t be shown', async (): Promise<void> => {
    row('login-news.example-bob')?.querySelector<HTMLButtonElement>('[data-testid="login-show"]')?.click();
    await settle();
    expect(queryByTestId(fixture, 'passwords-message')?.textContent).toContain('Not saved.');
  });

  it('finds sign-ins by site or username, and deletes one', async (): Promise<void> => {
    const filter: unknown = queryByTestId(fixture, 'passwords-filter');
    if (filter instanceof HTMLInputElement) {
      filter.value = 'bob';
      filter.dispatchEvent(new Event('input'));
    }
    await settle();
    expect(row('login-shop.example-ada')).toBeUndefined();
    row('login-news.example-bob')?.querySelector<HTMLButtonElement>('[data-testid="login-remove"]')?.click();
    await settle();
    expect(bridge.browser.savedLogins.map((login: { readonly username: string }): string => login.username)).toEqual([
      'ada',
    ]);
  });

  it('changes a username and password', async (): Promise<void> => {
    row('login-shop.example-ada')?.querySelector<HTMLButtonElement>('[data-testid="login-edit"]')?.click();
    await settle();
    const username: unknown = queryByTestId(fixture, 'login-username');
    const password: unknown = queryByTestId(fixture, 'login-password');
    if (username instanceof HTMLInputElement && password instanceof HTMLInputElement) {
      username.value = 'ada.l';
      username.dispatchEvent(new Event('input'));
      password.value = 'better';
      password.dispatchEvent(new Event('input'));
    }
    queryByTestId(fixture, 'login-save')?.click();
    await settle();
    expect(bridge.browser.savedLogins[0]?.username).toBe('ada.l');
    expect(bridge.browser.savedPasswords.get(adaId)).toBe('better');
  });
});
