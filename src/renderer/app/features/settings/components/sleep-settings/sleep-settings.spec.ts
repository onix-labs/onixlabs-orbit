import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SleepSettings } from './sleep-settings';

describe('SleepSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<SleepSettings>;

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(SleepSettings);
    await settle();
  });

  function select(): HTMLSelectElement {
    const element: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'sleep-tabs-after')?.querySelector(
      'select',
    );
    if (element === null || element === undefined) {
      throw new Error('No select.');
    }
    return element;
  }

  it('puts tabs to sleep after an hour to begin with, and can be told never to', async (): Promise<void> => {
    expect(select().value).toBe('60');
    select().value = '0';
    select().dispatchEvent(new Event('change'));
    await settle();
    expect(bridge.browser.preferences.sleepTabsAfterMinutes).toBe(0);
  });
});
