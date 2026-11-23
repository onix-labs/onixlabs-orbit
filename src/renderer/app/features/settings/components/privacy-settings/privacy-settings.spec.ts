import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { PrivacySettings } from './privacy-settings';

describe('PrivacySettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<PrivacySettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.cookieExceptions = ['shop.example'];
    bridge.browser.cookieSites = [
      { site: 'news.example', cookies: 4 },
      { site: 'shop.example', cookies: 1 },
    ];
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(PrivacySettings);
    await settle();
  });

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  it('turns on blocking other sites’ cookies and always using secure connections', async (): Promise<void> => {
    queryByTestId(fixture, 'block-third-party-cookies')?.querySelector('input')?.click();
    await settle();
    queryByTestId(fixture, 'https-first')?.querySelector('input')?.click();
    await settle();
    expect(bridge.browser.preferences.blockThirdPartyCookies).toBe(true);
    expect(bridge.browser.preferences.httpsFirst).toBe(true);
  });

  it('blocks other sites’ cookies on a site again', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'cookie-exceptions')?.textContent).toContain('shop.example');
    queryByTestId(fixture, 'block-cookies-again-shop.example')?.click();
    await settle();
    expect(bridge.browser.cookieExceptions).toEqual([]);
  });

  it('lists the sites keeping cookies, finds one, and clears one', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'cookie-sites')?.textContent).toContain('4 cookies');
    const filter: unknown = queryByTestId(fixture, 'cookie-sites-filter');
    if (filter instanceof HTMLInputElement) {
      filter.value = 'shop';
      filter.dispatchEvent(new Event('input'));
    }
    await settle();
    expect(queryByTestId(fixture, 'cookie-sites')?.textContent).not.toContain('news.example');
    queryByTestId(fixture, 'clear-site-shop.example')?.click();
    await settle();
    expect(bridge.browser.cookieSites).toEqual([{ site: 'news.example', cookies: 4 }]);
  });
});
