import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, type UrlTree } from '@angular/router';
import type { TabState } from '@shared/browser/tab-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { AppPath } from '../../../../app-path';
import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AnswerText } from './answer-text';

describe('AnswerText', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<AnswerText>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: AppPath.Browser, children: [] },
          { path: AppPath.Mail, children: [] },
        ]),
        { provide: OrbitBridge, useValue: bridge },
      ],
    });
    fixture = TestBed.createComponent(AnswerText);
    fixture.componentRef.setInput('text', 'Try [Orbit](https://onixlabs.io).\n\n```sh\nnpm test\n```');
    await fixture.whenStable();
  });

  it('shows the answer formatted', (): void => {
    expect(queryByTestId(fixture, 'answer-content')?.querySelector('pre')?.textContent).toBe('npm test');
  });

  it('copies a code block', async (): Promise<void> => {
    queryByTestId(fixture, 'copy-code')?.click();
    await fixture.whenStable();

    expect(bridge.copiedTexts).toEqual(['npm test']);
  });

  it('opens a link in a new browser tab', async (): Promise<void> => {
    hostElement(fixture).querySelector<HTMLElement>('[data-orbit-href]')?.click();
    await fixture.whenStable();

    const tabs: ReadonlyArray<TabState> = (await bridge.browser.getState()).tabs;
    expect(tabs.some((tab: TabState): boolean => tab.url.startsWith('https://onixlabs.io'))).toBe(true);
  });

  it('starts a new message in mail from an email address', async (): Promise<void> => {
    fixture.componentRef.setInput('text', 'Write to [Ada](mailto:ada@example.com?subject=Hi).');
    await fixture.whenStable();

    hostElement(fixture).querySelector<HTMLElement>('[data-orbit-mailto]')?.click();
    await fixture.whenStable();

    const router: Router = TestBed.inject(Router);
    const url: UrlTree = router.parseUrl(router.url);
    expect(url.root.children['primary']?.toString()).toBe(AppPath.Mail);
    expect(url.queryParams).toEqual({ compose: 'new', mailto: 'mailto:ada@example.com?subject=Hi' });
  });
});
