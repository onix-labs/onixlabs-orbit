import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type OnInit,
  PendingTasks,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import { Notice } from '@pebble/components/notice/notice';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { BackupEntry } from '@shared/backup/backup-entry';
import { BackupFrequency } from '@shared/backup/backup-frequency';
import { backupLimits } from '@shared/backup/backup-limits';
import { isBackupFrequency } from '@shared/backup/is-backup-frequency';
import type { BackupOverview } from '@shared/backup/backup-overview';
import { BackupReason } from '@shared/backup/backup-reason';
import { DatabaseHealth } from '@shared/backup/database-health';
import { formatBytes } from '@shared/downloads/format-bytes';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { NotesMirrorStatus } from '@shared/notes/notes-mirror-status';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

const reasonLabels: ReadonlyMap<BackupReason, string> = new Map<BackupReason, string>([
  [BackupReason.Scheduled, 'On schedule'],
  [BackupReason.Manual, 'Backed up by you'],
  [BackupReason.BeforeUpgrade, 'Before an update'],
  [BackupReason.BeforeRestore, 'Before a restore'],
]);

/**
 * Settings › Backup: where Orbit backs up its database, how often and how many it keeps, how it
 * has been going (with a clear warning when backups fail or the data is damaged), "Back up now",
 * the backups to restore from, and the plain-file copy of the notes.
 */
@Component({
  selector: 'app-backup-settings',
  imports: [Button, Card, Icon, List, ListItem, Notice, SegmentedControl],
  templateUrl: './backup-settings.html',
  styleUrl: './backup-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BackupSettings implements OnInit {
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly frequencyOptions: ReadonlyArray<SegmentedOption> = [
    { value: BackupFrequency.Hourly, label: 'Every hour' },
    { value: BackupFrequency.Daily, label: 'Every day' },
    { value: BackupFrequency.Weekly, label: 'Every week' },
  ];
  protected readonly keepOptions: ReadonlyArray<SegmentedOption> = backupLimits.keepChoices.map(
    (keep: number): SegmentedOption => ({ value: String(keep), label: String(keep) }),
  );
  protected readonly overview: WritableSignal<BackupOverview | undefined> = signal<BackupOverview | undefined>(
    undefined,
  );
  protected readonly isBackingUp: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly mirror: WritableSignal<NotesMirrorStatus | undefined> = signal<NotesMirrorStatus | undefined>(
    undefined,
  );
  protected readonly isDamaged: Signal<boolean> = computed<boolean>(
    (): boolean => this.overview()?.status.databaseHealth === DatabaseHealth.Damaged,
  );
  protected readonly lastBackup: Signal<string> = computed<string>((): string => {
    const at: string | undefined = this.overview()?.status.lastSucceededAt;
    return at === undefined ? 'Never' : this.when(at);
  });

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
    private readonly destroyRef: DestroyRef,
    private readonly pendingTasks: PendingTasks,
  ) {}

  public ngOnInit(): void {
    const unsubscribe: Unsubscribe = this.bridge.backup.onChanged((overview: BackupOverview): void => {
      this.overview.set(overview);
    });
    const unsubscribeMirror: Unsubscribe = this.bridge.notes.onMirrorChanged((status: NotesMirrorStatus): void => {
      this.mirror.set(status);
    });
    this.destroyRef.onDestroy((): void => {
      unsubscribe();
      unsubscribeMirror();
    });
    this.pendingTasks.run(async (): Promise<void> => {
      this.overview.set(await this.bridge.backup.getOverview());
      this.mirror.set(await this.bridge.notes.getMirror());
    });
  }

  protected when(iso: string): string {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }

  protected reasonOf(backup: BackupEntry): string {
    return reasonLabels.get(backup.reason) ?? backup.reason;
  }

  protected sizeOf(backup: BackupEntry): string {
    return formatBytes(backup.size);
  }

  protected async chooseFrequency(value: string): Promise<void> {
    if (isBackupFrequency(value)) {
      this.overview.set(await this.bridge.backup.updateSettings({ frequency: value }));
    }
  }

  protected async chooseKeep(value: string): Promise<void> {
    const keep: number = Number(value);
    if (backupLimits.keepChoices.includes(keep)) {
      this.overview.set(await this.bridge.backup.updateSettings({ keep }));
    }
  }

  protected async chooseFolder(): Promise<void> {
    this.overview.set(await this.bridge.backup.chooseFolder());
  }

  protected async useDefaultFolder(): Promise<void> {
    this.overview.set(await this.bridge.backup.useDefaultFolder());
  }

  protected async showFolder(): Promise<void> {
    await this.bridge.backup.showFolder();
  }

  protected async backUpNow(): Promise<void> {
    this.isBackingUp.set(true);
    try {
      const overview: BackupOverview = await this.bridge.backup.backUpNow();
      this.overview.set(overview);
      if (overview.status.failuresInARow === 0) {
        this.toasts.show('Backed up', Intent.Success);
      }
    } finally {
      this.isBackingUp.set(false);
    }
  }

  protected async chooseMirrorFolder(): Promise<void> {
    try {
      this.mirror.set(await this.bridge.notes.chooseMirrorFolder());
    } catch {
      this.toasts.show('Orbit could not use that folder. Choose another.', Intent.Danger);
    }
  }

  protected async stopMirror(): Promise<void> {
    this.mirror.set(await this.bridge.notes.stopMirror());
  }

  protected async restore(backup: BackupEntry): Promise<void> {
    const sure: boolean = await this.confirm.ask({
      heading: `Restore the backup from ${this.when(backup.createdAt)}?`,
      message:
        'Orbit restarts and puts every note, to-do and setting back as they were then. What you have now is kept as a backup first, so you can undo this by restoring it.',
      confirmLabel: 'Restore and Restart',
      destructive: true,
    });
    if (sure && !(await this.bridge.backup.restore({ name: backup.name }))) {
      this.toasts.show('That backup can’t be read, so nothing was changed', Intent.Danger);
    }
  }
}
