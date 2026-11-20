import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DownloadCommand } from '@shared/downloads/download-command';
import { DownloadState } from '@shared/downloads/download-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { sampleDownload } from '../../testing/sample-download';
import { DownloadsPage } from './downloads-page';

describe('DownloadsPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<DownloadsPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.downloads.add(sampleDownload({ id: 'd1', fileName: 'report.zip', state: DownloadState.Completed }));
    bridge.downloads.add(
      sampleDownload({ id: 'd2', fileName: 'photos.tar', url: 'https://cdn.example.org/p', startedAt: 2000 }),
    );
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(DownloadsPage);
    await fixture.whenStable();
  });

  function rowNames(): ReadonlyArray<string> {
    return [...hostElement(fixture).querySelectorAll('.row__name')].map((element: Element): string =>
      element.textContent.trim(),
    );
  }

  it('lists every download, newest first', (): void => {
    expect(rowNames()).toEqual(['photos.tar', 'report.zip']);
  });

  it('searches by name or address', async (): Promise<void> => {
    const input: HTMLInputElement | null | undefined = queryByTestId(fixture, 'downloads-search')?.querySelector(
      'input',
    );
    if (input === null || input === undefined) {
      throw new Error('No search field.');
    }
    input.value = 'example.org';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(rowNames()).toEqual(['photos.tar']);
  });

  it('runs a command on a download', async (): Promise<void> => {
    queryByTestId(fixture, 'download-pause')?.click();
    await fixture.whenStable();
    expect(bridge.downloads.commands).toEqual([{ id: 'd2', command: DownloadCommand.Pause }]);
  });

  it('clears finished downloads', async (): Promise<void> => {
    queryByTestId(fixture, 'clear-finished')?.click();
    await fixture.whenStable();
    expect(rowNames()).toEqual(['photos.tar']);
  });

  it('shows and changes the download settings', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'download-folder')?.textContent).toContain('/Users/preview/Downloads');
    queryByTestId(fixture, 'ask-where-to-save')?.querySelector('input')?.click();
    await fixture.whenStable();
    await expect(bridge.downloads.getSettings()).resolves.toMatchObject({ askWhereToSave: true });
    queryByTestId(fixture, 'choose-folder')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'download-folder')?.textContent).toContain('/Users/preview/Folder 1');
  });
});
