import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DatabaseHealth } from '@shared/backup/database-health';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { BackupSettings } from './backup-settings';

describe('BackupSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<BackupSettings>;

  async function show(): Promise<void> {
    fixture = TestBed.createComponent(BackupSettings);
    await fixture.whenStable();
  }

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
  });

  it('warns that backups on Orbit’s own folder don’t survive the disk failing', async (): Promise<void> => {
    await show();
    expect(queryByTestId(fixture, 'backup-same-disk')?.textContent).toContain('another drive');
    expect(queryByTestId(fixture, 'last-backup')?.textContent).toContain('Never');
  });

  it('backs up now and lists the backup', async (): Promise<void> => {
    await show();
    queryByTestId(fixture, 'back-up-now')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'backup-manual')?.textContent).toContain('Backed up by you');
    expect(queryByTestId(fixture, 'last-backup')?.textContent).not.toContain('Never');
  });

  it('says clearly when backups have been failing', async (): Promise<void> => {
    bridge.backup.status = {
      ...bridge.backup.status,
      failuresInARow: 3,
      lastError: 'Orbit could not write to the backup folder.',
      lastFailedAt: '2026-11-22T09:00:00.000Z',
    };
    await show();
    expect(queryByTestId(fixture, 'backup-failing')?.textContent).toContain('could not write');
  });

  it('says when the data is damaged', async (): Promise<void> => {
    bridge.backup.status = { ...bridge.backup.status, databaseHealth: DatabaseHealth.Damaged };
    await show();
    expect(queryByTestId(fixture, 'backup-damaged')?.textContent).toContain('Restore one of the backups');
  });

  it('chooses a folder through the main process, and the warning goes', async (): Promise<void> => {
    await show();
    queryByTestId(fixture, 'choose-backup-folder')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'backup-folder')?.textContent).toContain('iCloud Drive');
    expect(queryByTestId(fixture, 'backup-same-disk')).toBeUndefined();
  });

  it('starts and stops the plain-file copy of the notes', async (): Promise<void> => {
    await show();
    expect(queryByTestId(fixture, 'notes-mirror-folder')).toBeUndefined();
    queryByTestId(fixture, 'choose-notes-mirror')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'notes-mirror-folder')?.textContent).toContain('Orbit Notes');
    queryByTestId(fixture, 'stop-notes-mirror')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'notes-mirror-folder')).toBeUndefined();
  });
});
