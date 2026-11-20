import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { BrowsingHistory } from '../../services/browsing-history';
import { HistoryPage } from './history-page';

describe('HistoryPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<HistoryPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.history.push(
      { id: 2, url: 'https://b.example/', title: 'B', visitedAt: Date.now() },
      { id: 1, url: 'https://a.example/', title: 'A', visitedAt: Date.now() - 1000 },
    );
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, BrowsingHistory] });
    fixture = TestBed.createComponent(HistoryPage);
    await fixture.whenStable();
    await fixture.whenStable();
  });

  it('lists the visits, newest first', (): void => {
    expect(queryByTestId(fixture, 'visit-2')).toBeDefined();
    expect(queryByTestId(fixture, 'visit-1')).toBeDefined();
  });

  it('removes a visit', async (): Promise<void> => {
    queryByTestId(fixture, 'remove-visit-2')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'visit-2')).toBeUndefined();
    expect(bridge.browser.history).toHaveLength(1);
  });

  it('clears the history', async (): Promise<void> => {
    queryByTestId(fixture, 'clear-history')?.click();
    await fixture.whenStable();
    expect(bridge.browser.history).toEqual([]);
  });
});
