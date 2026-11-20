import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PopoverHarness } from '@pebble/components/popover/testing/popover-harness';
import { DownloadState } from '@shared/downloads/download-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { sampleDownload } from '../../testing/sample-download';
import { DownloadsButton } from './downloads-button';

describe('DownloadsButton', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<DownloadsButton>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(DownloadsButton);
    await fixture.whenStable();
  });

  it('says there is nothing downloading', (): void => {
    expect(queryByTestId(fixture, 'downloads-button')?.getAttribute('aria-label')).toBe('Downloads');
    expect(hostElement(fixture).querySelector('[data-testid="downloads-ring"]')).toBeNull();
  });

  it('fills its ring as downloads progress', async (): Promise<void> => {
    bridge.downloads.add(sampleDownload());
    bridge.downloads.change(sampleDownload());
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'downloads-button')?.getAttribute('aria-label')).toBe(
      'Downloads: 1 in progress, 50%',
    );
    const ring: Element | null = hostElement(fixture).querySelector('[data-testid="downloads-ring"]');
    const length: number = Number(ring?.getAttribute('stroke-dasharray'));
    expect(Number(ring?.getAttribute('stroke-dashoffset'))).toBeCloseTo(length / 2);
  });

  it('lists recent downloads in its popover', async (): Promise<void> => {
    bridge.downloads.add(sampleDownload({ state: DownloadState.Completed }));
    bridge.downloads.change(sampleDownload({ state: DownloadState.Completed }));
    const popover: PopoverHarness = await TestbedHarnessEnvironment.loader(fixture).getHarness(PopoverHarness);
    await popover.toggle();
    expect(await popover.getLabel()).toBe('Recent downloads');
    const text: string | undefined = await popover.getText();
    expect(text).toContain('report.zip');
    expect(text).toContain('Show all downloads');
  });
});
