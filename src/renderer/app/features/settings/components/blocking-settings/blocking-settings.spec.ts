import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { BlockingSettings } from './blocking-settings';

describe('BlockingSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<BlockingSettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.blockingExceptions = ['news.example'];
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(BlockingSettings);
    await settle();
  });

  // The preferences and the sites arrive a moment after the component starts.
  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  it('lists the sites blocking is off for, and turns it back on for one', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'blocking-exceptions')?.textContent).toContain('news.example');
    queryByTestId(fixture, 'allow-again-news.example')?.click();
    await settle();
    expect(bridge.browser.blockingExceptions).toEqual([]);
    expect(queryByTestId(fixture, 'blocking-exceptions-empty')).toBeDefined();
  });

  it('turns blocking off', async (): Promise<void> => {
    queryByTestId(fixture, 'block-ads')?.querySelector('input')?.click();
    await settle();
    expect(bridge.browser.preferences.blockAds).toBe(false);
  });
});
