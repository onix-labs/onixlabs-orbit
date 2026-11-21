import { ChangeDetectionStrategy, Component, DestroyRef, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { Switch } from '@pebble/components/switch/switch';
import type { DownloadSettings } from '@shared/downloads/download-settings';
import type { DownloadSettingsUpdate } from '@shared/downloads/download-settings-update';

import { DownloadsStore } from '../../services/downloads-store';
import type { DownloadSettingsControls } from './download-settings-controls';

/**
 * Where downloads go, whether to ask each time, and whether to open documents, pictures and media when they finish.
 * Each change is saved at once.
 */
@Component({
  selector: 'app-download-settings-card',
  imports: [ReactiveFormsModule, Button, Card, Icon, Switch],
  templateUrl: './download-settings-card.html',
  styleUrl: './download-settings-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DownloadSettingsCard {
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly form: FormGroup<DownloadSettingsControls>;

  public constructor(
    protected readonly store: DownloadsStore,
    formBuilder: NonNullableFormBuilder,
    destroyRef: DestroyRef,
  ) {
    this.form = formBuilder.group<DownloadSettingsControls>({
      askWhereToSave: formBuilder.control<boolean>(false),
      openSafeFilesWhenDone: formBuilder.control<boolean>(false),
    });
    // The form lives outside the signal graph, so the stored settings are copied into it, quietly,
    // so copying doesn't save them straight back.
    effect((): void => {
      const settings: DownloadSettings | undefined = store.settings();
      if (settings !== undefined) {
        this.form.setValue(
          { askWhereToSave: settings.askWhereToSave, openSafeFilesWhenDone: settings.openSafeFilesWhenDone },
          { emitEvent: false },
        );
      }
    });
    this.form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((update: DownloadSettingsUpdate): void => {
      void store.updateSettings(update);
    });
  }

  protected async chooseFolder(): Promise<void> {
    await this.store.chooseFolder();
  }
}
