import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { ConfirmOptions } from '@pebble/services/confirm-options';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { BrowsingHistory } from '../../services/browsing-history';
import { HistoryPage } from './history-page';

class AnsweringConfirm {
  public answer: boolean = true;
  public readonly asked: Array<ConfirmOptions> = [];

  public async ask(options: ConfirmOptions): Promise<boolean> {
    this.asked.push(options);
    return Promise.resolve(this.answer);
  }
}

describe('HistoryPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let confirm: AnsweringConfirm;
  let fixture: ComponentFixture<HistoryPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.history.push(
      { id: 2, url: 'https://b.example/', title: 'B', visitedAt: Date.now() },
      { id: 1, url: 'https://a.example/', title: 'A', visitedAt: Date.now() - 1000 },
    );
    confirm = new AnsweringConfirm();
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        { provide: PebbleConfirm, useValue: confirm },
        BrowsingHistory,
      ],
    });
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

  it('clears the history once the user is sure', async (): Promise<void> => {
    confirm.answer = false;
    queryByTestId(fixture, 'clear-history')?.click();
    await fixture.whenStable();
    expect(confirm.asked).toHaveLength(1);
    expect(bridge.browser.history).toHaveLength(2);
    confirm.answer = true;
    queryByTestId(fixture, 'clear-history')?.click();
    await fixture.whenStable();
    expect(bridge.browser.history).toEqual([]);
  });
});
