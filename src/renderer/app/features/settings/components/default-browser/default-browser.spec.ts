import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { DefaultBrowser } from './default-browser';

describe('DefaultBrowser', (): void => {
  let bridge: PreviewOrbitBridge;

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
  });

  async function render(): Promise<ComponentFixture<DefaultBrowser>> {
    const fixture: ComponentFixture<DefaultBrowser> = TestBed.createComponent(DefaultBrowser);
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
    return fixture;
  }

  it('offers to make Orbit the default browser, and says once it is', async (): Promise<void> => {
    const fixture: ComponentFixture<DefaultBrowser> = await render();
    expect(queryByTestId(fixture, 'default-browser-state')?.textContent).toContain('isn’t your default browser');
    queryByTestId(fixture, 'make-default-browser')?.click();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'default-browser-state')?.textContent).toContain('Orbit is your default browser');
  });

  it('says only the installed app can be the default', async (): Promise<void> => {
    bridge.browser.defaultBrowser = { isDefault: false, canChange: false };
    const fixture: ComponentFixture<DefaultBrowser> = await render();
    expect(queryByTestId(fixture, 'make-default-browser')).toBeUndefined();
    expect(queryByTestId(fixture, 'default-browser-state')?.textContent).toContain('installed Orbit');
  });
});
