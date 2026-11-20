import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DownloadCommand } from '@shared/downloads/download-command';
import { DownloadState } from '@shared/downloads/download-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { sampleDownload } from '../../testing/sample-download';
import { DownloadRow } from './download-row';

describe('DownloadRow', (): void => {
  let fixture: ComponentFixture<DownloadRow>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(DownloadRow);
    fixture.componentRef.setInput('entry', sampleDownload());
    await fixture.whenStable();
  });

  it('shows the name, progress and where it came from', (): void => {
    const element: HTMLElement = hostElement(fixture);
    expect(element.textContent).toContain('report.zip');
    expect(queryByTestId(fixture, 'download-status')?.textContent).toContain('2 MB of 4 MB · 1 MB/s');
    expect(queryByTestId(fixture, 'download-status')?.textContent).toContain('files.example.com');
    expect(element.querySelector('pebble-progress-bar')?.getAttribute('aria-valuenow')).toBe('50');
  });

  it('offers the commands that fit, and emits the one pressed', (): void => {
    const seen: Array<DownloadCommand> = [];
    fixture.componentInstance.commandChosen.subscribe((command: DownloadCommand): void => {
      seen.push(command);
    });
    expect(queryByTestId(fixture, 'download-open')).toBeUndefined();
    queryByTestId(fixture, 'download-pause')?.click();
    expect(seen).toEqual([DownloadCommand.Pause]);
  });

  it('names each command for screen readers', (): void => {
    expect(queryByTestId(fixture, 'download-cancel')?.getAttribute('aria-label')).toBe('Cancel report.zip');
  });

  it('offers to open and show a finished download', async (): Promise<void> => {
    fixture.componentRef.setInput(
      'entry',
      sampleDownload({ state: DownloadState.Completed, receivedBytes: 4_000_000 }),
    );
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'download-open')).toBeDefined();
    expect(queryByTestId(fixture, 'download-reveal')?.getAttribute('title')).toBe('Show in Finder');
    expect(hostElement(fixture).querySelector('pebble-progress-bar')).toBeNull();
  });

  it('asks to keep or discard a dangerous file', async (): Promise<void> => {
    fixture.componentRef.setInput(
      'entry',
      sampleDownload({ fileName: 'setup.dmg', state: DownloadState.AwaitingConfirmation, isDangerous: true }),
    );
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'download-status')?.textContent).toContain('can harm your computer');
    expect(queryByTestId(fixture, 'download-keep')).toBeDefined();
    expect(queryByTestId(fixture, 'download-discard')).toBeDefined();
  });
});
