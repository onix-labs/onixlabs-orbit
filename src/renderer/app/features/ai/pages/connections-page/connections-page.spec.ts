import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { flushAsync } from '../../../../../../testing/flush-async';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { ConnectionsPage } from './connections-page';

describe('ConnectionsPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<ConnectionsPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(ConnectionsPage);
    await flushAsync();
    await fixture.whenStable();
  });

  it('lists connections and tests one', async (): Promise<void> => {
    expect(hostElement(fixture).textContent).toContain('Preview AI');
    queryByTestId(fixture, 'test-connection')?.click();
    await flushAsync();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'test-result')?.textContent).toContain('works');
  });

  it('adds a connection with its key, and shows only that it has one', async (): Promise<void> => {
    queryByTestId(fixture, 'add-connection')?.click();
    await fixture.whenStable();
    const key: HTMLInputElement | null | undefined = queryByTestId(fixture, 'api-key')?.querySelector('input');
    if (key === null || key === undefined) {
      throw new Error('No key field.');
    }
    key.value = 'sk-ant-secret';
    key.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    queryByTestId(fixture, 'save-connection')?.click();
    await flushAsync();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'connection-Claude (Anthropic)')?.textContent).toContain('Key saved');
    expect(hostElement(fixture).textContent).not.toContain('sk-ant-secret');
  });
});
