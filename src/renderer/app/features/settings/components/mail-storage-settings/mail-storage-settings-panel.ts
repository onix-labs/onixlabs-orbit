import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { MailStorage } from '@shared/mail/mail-storage';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * How much downloaded mail Orbit keeps for reading offline: the space it takes, the limit (the
 * longest unread is let go first past it), and a button to let it all go.
 */
@Component({
  selector: 'app-mail-storage-settings',
  imports: [Button, Select],
  templateUrl: './mail-storage-settings-panel.html',
  styleUrl: './mail-storage-settings-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MailStorageSettingsPanel implements OnInit {
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly limits: ReadonlyArray<SelectOption> = [
    { value: '250', label: '250 MB' },
    { value: '1024', label: '1 GB' },
    { value: '5120', label: '5 GB' },
    { value: '20480', label: '20 GB' },
  ];
  protected readonly storage: WritableSignal<MailStorage | undefined> = signal<MailStorage | undefined>(undefined);
  protected readonly used: Signal<string> = computed<string>((): string => {
    const bytes: number = this.storage()?.usedBytes ?? 0;
    return bytes >= 1024 * 1024 * 1024
      ? `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  });
  protected readonly limit: Signal<string> = computed<string>((): string =>
    String(this.storage()?.limitMegabytes ?? 1024),
  );

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
  ) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected async setLimit(value: string): Promise<void> {
    try {
      await this.bridge.mail.setStorageLimit({ limitMegabytes: Number(value) });
    } catch {
      this.toasts.show('Orbit could not keep that setting.', Intent.Danger);
    }
    await this.load();
  }

  protected async clear(): Promise<void> {
    const isSure: boolean = await this.confirm.ask({
      heading: 'Clear downloaded mail?',
      message:
        'Messages stay listed, and their text is fetched again when you open them. Until then they can’t be read offline.',
      confirmLabel: 'Clear',
    });
    if (!isSure) {
      return;
    }
    try {
      await this.bridge.mail.clearDownloads();
      this.toasts.show('Downloaded mail cleared', Intent.Success);
    } catch {
      this.toasts.show('Orbit could not clear downloaded mail.', Intent.Danger);
    }
    await this.load();
  }

  private async load(): Promise<void> {
    try {
      this.storage.set(await this.bridge.mail.getStorage());
    } catch {
      // The panel shows what it last knew.
    }
  }
}
